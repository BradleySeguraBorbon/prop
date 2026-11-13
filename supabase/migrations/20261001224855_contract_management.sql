-- =====================================================================
-- Gestión de contrato: fecha de los eventos manuales, terminar contratos
-- y reactivarlos con la aceptación del inquilino.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Fecha del evento: el día en que ocurrió u ocurrirá, que ubica el evento
-- en el calendario del contrato. Puede ser pasada o futura; created_at sigue
-- siendo cuándo se registró. Las filas existentes toman su fecha de registro.
-- ---------------------------------------------------------------------
alter table public.contract_events add column occurred_on date;
update public.contract_events set occurred_on = created_at::date;
alter table public.contract_events
  alter column occurred_on set default current_date,
  alter column occurred_on set not null;

-- ---------------------------------------------------------------------
-- Reactivación por solicitud. Una solicitud con contract_id reactiva ese
-- contrato en lugar de crear otro; el inquilino la acepta igual que una nueva.
-- La política de insert ya no exige contract_id nulo: lo valida el trigger.
-- ---------------------------------------------------------------------
drop policy "Contract managers can create requests" on public.contract_requests;

create policy "Contract managers can create requests"
on public.contract_requests for insert
to authenticated
with check (
  public.has_property_permission(property_id, 'contrato')
  and status = 'pendiente'
  and requested_by = (select auth.uid())
  and responded_at is null
);

create or replace function public.check_contract_request()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if not exists (select 1 from users where id = new.tenant_id and role = 'inquilino') then
    raise exception 'CONTRACT_TENANT_NOT_INQUILINO';
  end if;

  -- Reactivación: el contrato debe ser de esa propiedad y ese inquilino, y estar terminado
  if new.contract_id is not null and not exists (
    select 1 from contracts
    where id = new.contract_id
      and property_id = new.property_id
      and tenant_id = new.tenant_id
      and status in ('finalizado', 'cancelado')
  ) then
    raise exception 'CONTRACT_NOT_ENDED';
  end if;

  if exists (select 1 from contracts where property_id = new.property_id and status = 'activo') then
    raise exception 'PROPERTY_HAS_ACTIVE_CONTRACT';
  end if;

  if exists (select 1 from contracts where tenant_id = new.tenant_id and status = 'activo') then
    raise exception 'TENANT_HAS_ACTIVE_CONTRACT';
  end if;

  -- Aviso claro antes de que lo rechace el índice único
  if exists (
    select 1 from contract_requests
    where property_id = new.property_id and status = 'pendiente'
  ) then
    raise exception 'CONTRACT_REQUEST_PENDING';
  end if;

  return new;
end;
$$;

-- Al aceptar: una solicitud nueva crea el contrato; una de reactivación
-- actualiza el existente con los términos propuestos y lo vuelve a activo.
create or replace function public.respond_contract_request(p_request_id uuid, p_accept boolean)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_request contract_requests;
  v_contract_id uuid;
begin
  select * into v_request
  from contract_requests
  where id = p_request_id
    and tenant_id = (select auth.uid())
    and status = 'pendiente'
  for update;

  if not found then
    raise exception 'CONTRACT_REQUEST_NOT_PENDING';
  end if;

  if not p_accept then
    update contract_requests
    set status = 'rechazada', responded_at = now()
    where id = p_request_id;
    return null;
  end if;

  if not is_property_active(v_request.property_id) then
    raise exception 'PLAN_REQUIRED';
  end if;

  -- Pudo cambiar algo desde que se envió la solicitud
  if exists (select 1 from contracts where property_id = v_request.property_id and status = 'activo') then
    raise exception 'PROPERTY_HAS_ACTIVE_CONTRACT';
  end if;

  if exists (select 1 from contracts where tenant_id = v_request.tenant_id and status = 'activo') then
    raise exception 'TENANT_HAS_ACTIVE_CONTRACT';
  end if;

  if v_request.contract_id is null then
    insert into contracts (property_id, tenant_id, start_date, end_date, monthly_amount, payment_day)
    values (
      v_request.property_id, v_request.tenant_id, v_request.start_date,
      v_request.end_date, v_request.monthly_amount, v_request.payment_day
    )
    returning id into v_contract_id;
  else
    -- Indicador que deja pasar la guardia de reactivación solo en esta transacción
    perform set_config('prop.contract_reactivation', 'on', true);
    update contracts set
      start_date = v_request.start_date,
      end_date = v_request.end_date,
      monthly_amount = v_request.monthly_amount,
      payment_day = v_request.payment_day,
      status = 'activo'
    where id = v_request.contract_id
      and status in ('finalizado', 'cancelado');
    if not found then
      raise exception 'CONTRACT_NOT_ENDED';
    end if;
    perform set_config('prop.contract_reactivation', 'off', true);
    v_contract_id := v_request.contract_id;
  end if;

  update contract_requests
  set status = 'aceptada', contract_id = v_contract_id, responded_at = now()
  where id = p_request_id;

  -- El inquilino ya tiene contrato: sus otras solicitudes dejan de tener sentido
  update contract_requests
  set status = 'cancelada', responded_at = now()
  where tenant_id = v_request.tenant_id
    and status = 'pendiente'
    and id <> p_request_id;

  return v_contract_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Guardia: un contrato terminado solo vuelve a activo por una solicitud
-- aceptada (respond_contract_request), nunca por un update directo,
-- para que el inquilino consienta la reactivación.
-- ---------------------------------------------------------------------
create function public.guard_contract_reactivation()
returns trigger
language plpgsql
as $$
begin
  if old.status <> 'activo' and new.status = 'activo'
     and coalesce(current_setting('prop.contract_reactivation', true), 'off') <> 'on' then
    raise exception 'CONTRACT_REACTIVATION_REQUIRES_REQUEST';
  end if;
  return new;
end;
$$;

create trigger contracts_guard_reactivation
  before update of status on public.contracts
  for each row execute function public.guard_contract_reactivation();

-- ---------------------------------------------------------------------
-- Estado de la propiedad: además de ocupada al crear y pausada al terminar,
-- vuelve a ocupada cuando un contrato terminado se reactiva.
-- ---------------------------------------------------------------------
create or replace function public.sync_property_status_from_contract()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.status = 'activo' then
    update properties set status = 'ocupada' where id = new.property_id;
  elsif tg_op = 'UPDATE' and old.status = 'activo' and new.status <> 'activo' then
    update properties set status = 'pausada' where id = new.property_id;
  elsif tg_op = 'UPDATE' and old.status <> 'activo' and new.status = 'activo' then
    update properties set status = 'ocupada' where id = new.property_id;
  end if;
  return new;
end;
$$;
