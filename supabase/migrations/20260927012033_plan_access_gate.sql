-- =====================================================================
-- Propiedades incluidas en la gestión de pago.
-- Publicar es gratis. La parte de pago (contrato, pagos, tickets, bitácora,
-- gestores) solo admite escrituras en propiedades incluidas cuyo dueño tiene
-- una suscripción vigente. Las lecturas no cambian: sin plan, todo queda
-- congelado en solo lectura, no invisible.
-- Esta verificación es independiente de has_property_permission:
-- una pregunta es quién eres, la otra si la propiedad está pagada.
-- =====================================================================

alter table public.properties
  add column is_managed boolean not null default false;

-- El grant por columna de properties no la incluye; solo se marca por update
grant update (is_managed) on public.properties to authenticated;

-- =====================================================================
-- Funciones
-- =====================================================================

-- Unidades que cubre la suscripción vigente del dueño (plan + adicionales), o 0.
-- Vigente: activa y con menos de 7 días de vencida (período de gracia del cobro).
-- Único lugar donde se define la vigencia.
create function public.owner_active_units(p_owner_id uuid)
returns integer
language sql stable
security definer set search_path = public
as $$
  select coalesce(max(pl.included_units + s.extra_units), 0)
  from subscriptions s
  join plans pl on pl.id = s.plan_id
  where s.owner_id = p_owner_id
    and s.status = 'activa'
    and s.end_date > now() - interval '7 days';
$$;

-- Propiedad incluida en la gestión y cubierta por una suscripción vigente
create function public.is_property_active(p_property_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from properties p
    where p.id = p_property_id
      and p.is_managed
      and owner_active_units(p.owner_id) > 0
  );
$$;

-- Lo mismo a partir del contrato o del ticket, para las tablas que no guardan property_id
create function public.is_contract_active(p_contract_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from contracts c
    where c.id = p_contract_id and is_property_active(c.property_id)
  );
$$;

create function public.is_ticket_active(p_ticket_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from tickets t
    where t.id = p_ticket_id and is_contract_active(t.contract_id)
  );
$$;

-- owner_active_units solo se usa dentro de otras funciones: no se expone al cliente
revoke execute on function public.owner_active_units(uuid) from public, anon, authenticated;

revoke execute on function public.is_property_active(uuid) from public, anon;
grant execute on function public.is_property_active(uuid) to authenticated;

revoke execute on function public.is_contract_active(uuid) from public, anon;
grant execute on function public.is_contract_active(uuid) to authenticated;

revoke execute on function public.is_ticket_active(uuid) from public, anon;
grant execute on function public.is_ticket_active(uuid) to authenticated;

-- =====================================================================
-- Límite de propiedades gestionadas.
-- Trigger y no política: aplica también al backend, da un mensaje legible
-- y no obliga a contar filas hermanas dentro de una política.
-- Solo valida al marcar; desmarcar siempre se permite, y si la suscripción
-- vence las banderas se conservan.
-- =====================================================================

create function public.check_unit_limit()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_limit integer;
  v_count integer;
begin
  if not new.is_managed or (tg_op = 'UPDATE' and old.is_managed) then
    return new;
  end if;

  -- Serializa los marcados del mismo dueño para que dos a la vez no superen el límite
  perform 1 from users where id = new.owner_id for update;

  v_limit := owner_active_units(new.owner_id);
  if v_limit = 0 then
    raise exception 'Se necesita una suscripción activa para gestionar propiedades';
  end if;

  select count(*) into v_count
  from properties
  where owner_id = new.owner_id and is_managed and id <> new.id;

  if v_count + 1 > v_limit then
    raise exception 'Tu plan permite % propiedades gestionadas', v_limit;
  end if;

  return new;
end;
$$;

create trigger properties_check_unit_limit
  before insert or update of is_managed on public.properties
  for each row execute function public.check_unit_limit();

-- =====================================================================
-- Bloqueo de escrituras con políticas restrictivas.
-- Se combinan con AND con las políticas existentes, que no se modifican.
-- Solo insert y update: ningún select cambia.
-- Las reseñas quedan fuera a propósito: si se bloquearan, un propietario
-- podría dejar vencer su plan para impedir una reseña negativa.
-- =====================================================================

-- Contracts
create policy "Contract inserts require an active plan"
on public.contracts as restrictive for insert
to authenticated
with check (public.is_property_active(property_id));

create policy "Contract updates require an active plan"
on public.contracts as restrictive for update
to authenticated
using (true)
with check (public.is_property_active(property_id));

-- Property managers (delete no se bloquea: el dueño siempre puede quitar a un gestor)
create policy "Manager inserts require an active plan"
on public.property_managers as restrictive for insert
to authenticated
with check (public.is_property_active(property_id));

create policy "Manager updates require an active plan"
on public.property_managers as restrictive for update
to authenticated
using (true)
with check (public.is_property_active(property_id));

-- Payments
create policy "Payment inserts require an active plan"
on public.payments as restrictive for insert
to authenticated
with check (public.is_contract_active(contract_id));

create policy "Payment updates require an active plan"
on public.payments as restrictive for update
to authenticated
using (true)
with check (public.is_contract_active(contract_id));

-- Tickets
create policy "Ticket inserts require an active plan"
on public.tickets as restrictive for insert
to authenticated
with check (public.is_contract_active(contract_id));

create policy "Ticket updates require an active plan"
on public.tickets as restrictive for update
to authenticated
using (true)
with check (public.is_contract_active(contract_id));

-- Contract events (inmutables: solo insert)
create policy "Contract event inserts require an active plan"
on public.contract_events as restrictive for insert
to authenticated
with check (public.is_contract_active(contract_id));

-- Ticket updates y attachments (inmutables: solo insert)
create policy "Ticket update inserts require an active plan"
on public.ticket_updates as restrictive for insert
to authenticated
with check (public.is_ticket_active(ticket_id));

create policy "Ticket attachment inserts require an active plan"
on public.ticket_attachments as restrictive for insert
to authenticated
with check (public.is_ticket_active(ticket_id));

-- Storage: solo afecta al bucket ticket-attachments
create policy "Ticket attachment uploads require an active plan"
on storage.objects as restrictive for insert
to authenticated
with check (
  bucket_id <> 'ticket-attachments'
  or exists (
    select 1 from public.tickets t
    where t.id::text = (storage.foldername(name))[1]
      and public.is_ticket_active(t.id)
  )
);

-- =====================================================================
-- report_payment es security definer y no pasa por RLS:
-- se le agrega la misma verificación.
-- =====================================================================
create or replace function public.report_payment(p_payment_id uuid, p_paid_at timestamptz, p_reference text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update payments p set
    status = 'por_confirmar',
    paid_at = p_paid_at,
    reference = p_reference
  from contracts c
  where p.id = p_payment_id
    and c.id = p.contract_id
    and c.tenant_id = (select auth.uid())
    and p.status in ('pendiente', 'atrasado')
    and is_property_active(c.property_id);

  if not found then
    raise exception 'No se puede reportar el pago';
  end if;
end;
$$;
