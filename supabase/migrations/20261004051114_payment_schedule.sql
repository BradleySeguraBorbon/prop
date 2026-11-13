-- =====================================================================
-- Cuotas mensuales del contrato.
-- Las filas de payments se generan solas: al crear o reactivar el contrato,
-- al editar sus términos y, en contratos sin fin, manteniendo 12 meses por
-- delante. Al finalizar, se borran las futuras pendientes; las anteriores
-- quedan en solo lectura. Solo el inquilino y quien tiene 'pagos' las ven.
-- =====================================================================

-- Cuándo envió el inquilino su aviso ("aviso recibido el…")
alter table public.payments add column reported_at timestamptz;

-- ---------------------------------------------------------------------
-- Generación: una cuota por mes, desde la primera fecha de pago a partir de
-- p_from (y nunca antes del inicio) hasta end_date o, sin fin, 12 meses
-- adelante. Inserta solo los meses que faltan: no duplica ni pisa estados.
-- Uso interno de los triggers y de ensure_contract_payments.
-- ---------------------------------------------------------------------
create function public.generate_contract_payments(p_contract_id uuid, p_from date)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_contract contracts;
  v_from date;
  v_until date;
  v_month date;
  v_due date;
begin
  select * into v_contract from contracts where id = p_contract_id;
  if not found or v_contract.status <> 'activo' then
    return;
  end if;

  v_from := greatest(p_from, v_contract.start_date);
  v_until := coalesce(v_contract.end_date, (current_date + interval '12 months')::date);
  v_month := date_trunc('month', v_from)::date;

  loop
    -- payment_day va de 1 a 28: existe en todos los meses
    v_due := v_month + (v_contract.payment_day - 1);
    exit when v_due > v_until;
    if v_due >= v_from then
      insert into payments (contract_id, billing_month, amount, due_date)
      values (v_contract.id, v_month, v_contract.monthly_amount, v_due)
      on conflict (contract_id, billing_month) do nothing;
    end if;
    v_month := (v_month + interval '1 month')::date;
  end loop;
end;
$$;

revoke execute on function public.generate_contract_payments(uuid, date) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Cuotas según el ciclo del contrato:
-- - al crearse: desde el inicio;
-- - al reactivarse: desde hoy (o el inicio, si es posterior); los meses en
--   que estuvo terminado no generan cuotas;
-- - al editar términos: las futuras pendientes se borran y se regeneran con
--   los nuevos; las pasadas, pagadas o avisadas no se tocan;
-- - al finalizar: se borran las futuras pendientes.
-- ---------------------------------------------------------------------
create function public.sync_contract_payments()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform generate_contract_payments(new.id, new.start_date);
    return new;
  end if;

  if old.status = 'activo' and new.status <> 'activo' then
    delete from payments
    where contract_id = new.id and status = 'pendiente' and due_date > current_date;
    return new;
  end if;

  if old.status <> 'activo' and new.status = 'activo' then
    perform generate_contract_payments(new.id, greatest(new.start_date, current_date));
    return new;
  end if;

  if new.status = 'activo' and (
    new.monthly_amount is distinct from old.monthly_amount
    or new.payment_day is distinct from old.payment_day
    or new.start_date is distinct from old.start_date
    or new.end_date is distinct from old.end_date
  ) then
    delete from payments
    where contract_id = new.id
      and status = 'pendiente'
      and (due_date >= current_date or due_date < new.start_date or (new.end_date is not null and due_date > new.end_date));
    perform generate_contract_payments(new.id, new.start_date);
  end if;

  return new;
end;
$$;

create trigger contracts_sync_payments
  after insert or update of status, monthly_amount, payment_day, start_date, end_date on public.contracts
  for each row execute function public.sync_contract_payments();

-- ---------------------------------------------------------------------
-- Mantiene 12 meses de cuotas por delante en contratos sin fin. La app la
-- llama al abrir el contrato o sus pagos. Sin plan vigente, o sin permiso
-- para ver los pagos, no hace nada.
-- ---------------------------------------------------------------------
create function public.ensure_contract_payments(p_contract_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if not has_contract_permission(p_contract_id, 'pagos') or not is_contract_active(p_contract_id) then
    return;
  end if;
  perform generate_contract_payments(p_contract_id, current_date);
end;
$$;

revoke execute on function public.ensure_contract_payments(uuid) from public, anon;
grant execute on function public.ensure_contract_payments(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Aviso de pago del inquilino: además guarda cuándo lo envió.
-- ---------------------------------------------------------------------
create or replace function public.report_payment(p_payment_id uuid, p_paid_at timestamptz, p_reference text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update payments p set
    status = 'por_confirmar',
    paid_at = p_paid_at,
    reference = p_reference,
    reported_at = now()
  from contracts c
  where p.id = p_payment_id
    and c.id = p.contract_id
    and c.tenant_id = (select auth.uid())
    and p.status in ('pendiente', 'atrasado')
    and is_property_active(c.property_id);

  if not found then
    raise exception 'PAYMENT_REPORT_NOT_ALLOWED';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Lectura de pagos: el inquilino y quien tiene 'pagos'. El gestor de
-- mantenimiento ve el contrato, pero no sus pagos.
-- ---------------------------------------------------------------------
drop policy "Tenant, owner and managers can view payments" on public.payments;

create policy "Tenant and payment managers can view payments"
on public.payments for select
to authenticated
using (public.has_contract_permission(contract_id, 'pagos'));

-- Bitácora: los eventos de pago siguen la misma regla. El gestor de
-- mantenimiento ve el resto de la bitácora, pero no los pagos.
drop policy "Tenant, owner and managers can view contract events" on public.contract_events;

create policy "Contract viewers can see events, payments only with permission"
on public.contract_events for select
to authenticated
using (
  public.can_view_contract(contract_id)
  and (event_type <> 'pago' or public.has_contract_permission(contract_id, 'pagos'))
);

-- Contratos activos que ya existían: sus cuotas desde el inicio
select public.generate_contract_payments(id, start_date) from public.contracts where status = 'activo';
