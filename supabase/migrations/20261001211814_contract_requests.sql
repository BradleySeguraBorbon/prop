-- =====================================================================
-- Solicitudes de contrato.
-- El dueño (o un gestor con 'contrato') busca al inquilino por correo y le
-- propone los términos. El contrato solo se crea cuando el inquilino acepta,
-- así contracts guarda únicamente contratos reales.
-- Los cambios de estado van por RPC: la tabla no admite update ni delete.
-- =====================================================================

create type public.contract_request_status as enum ('pendiente', 'aceptada', 'rechazada', 'cancelada');

create table public.contract_requests (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  tenant_id uuid not null references public.users(id),
  requested_by uuid not null default auth.uid() references public.users(id),
  start_date date not null,
  end_date date,
  monthly_amount numeric(10,2) not null check (monthly_amount > 0),
  payment_day integer not null check (payment_day between 1 and 28),
  status public.contract_request_status not null default 'pendiente',
  contract_id uuid references public.contracts(id),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (end_date is null or end_date > start_date)
);

-- Una sola solicitud pendiente por propiedad
create unique index contract_requests_pending_property_idx
  on public.contract_requests (property_id) where status = 'pendiente';
create index contract_requests_tenant_idx on public.contract_requests (tenant_id);

alter table public.contract_requests enable row level security;

-- =====================================================================
-- Políticas
-- =====================================================================

create policy "Tenant and contract managers can view requests"
on public.contract_requests for select
to authenticated
using (
  tenant_id = (select auth.uid())
  or public.has_property_permission(property_id, 'contrato')
);

-- Una solicitud nace pendiente, a nombre de quien la envía y sin contrato
create policy "Contract managers can create requests"
on public.contract_requests for insert
to authenticated
with check (
  public.has_property_permission(property_id, 'contrato')
  and status = 'pendiente'
  and requested_by = (select auth.uid())
  and contract_id is null
  and responded_at is null
);

-- Parte de pago: crear una solicitud exige plan vigente
create policy "Contract request inserts require an active plan"
on public.contract_requests as restrictive for insert
to authenticated
with check (public.is_property_active(property_id));

-- =====================================================================
-- Validación al crear
-- Es security definer porque lee la cuenta del inquilino y los contratos,
-- que el dueño todavía no puede ver por RLS.
-- =====================================================================

create function public.check_contract_request()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if not exists (select 1 from users where id = new.tenant_id and role = 'inquilino') then
    raise exception 'CONTRACT_TENANT_NOT_INQUILINO';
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

create trigger contract_requests_check
  before insert on public.contract_requests
  for each row execute function public.check_contract_request();

-- =====================================================================
-- Respuesta del inquilino
-- Al aceptar crea el contrato; log_contract_event registra contract.created
-- con el inquilino como actor. Devuelve el id del contrato, o null si rechaza.
-- =====================================================================

create function public.respond_contract_request(p_request_id uuid, p_accept boolean)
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

  insert into contracts (property_id, tenant_id, start_date, end_date, monthly_amount, payment_day)
  values (
    v_request.property_id, v_request.tenant_id, v_request.start_date,
    v_request.end_date, v_request.monthly_amount, v_request.payment_day
  )
  returning id into v_contract_id;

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

revoke execute on function public.respond_contract_request(uuid, boolean) from public, anon;
grant execute on function public.respond_contract_request(uuid, boolean) to authenticated;

-- =====================================================================
-- Cancelación por el dueño o un gestor con 'contrato'.
-- No exige plan, igual que quitar un gestor: retirar algo no se bloquea.
-- =====================================================================

create function public.cancel_contract_request(p_request_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update contract_requests
  set status = 'cancelada', responded_at = now()
  where id = p_request_id
    and status = 'pendiente'
    and has_property_permission(property_id, 'contrato');

  if not found then
    raise exception 'CONTRACT_REQUEST_NOT_PENDING';
  end if;
end;
$$;

revoke execute on function public.cancel_contract_request(uuid) from public, anon;
grant execute on function public.cancel_contract_request(uuid) to authenticated;

-- =====================================================================
-- Estado de la propiedad según su contrato.
-- Con un contrato activo queda ocupada. Al finalizar o cancelarse pasa a
-- pausada, no a publicada: tras un desalojo suele hacer falta mantenimiento,
-- así que el dueño la vuelve a publicar a mano.
-- =====================================================================

create function public.sync_property_status_from_contract()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.status = 'activo' then
    update properties set status = 'ocupada' where id = new.property_id;
  elsif tg_op = 'UPDATE' and old.status = 'activo' and new.status <> 'activo' then
    update properties set status = 'pausada' where id = new.property_id;
  end if;
  return new;
end;
$$;

create trigger contracts_sync_property_status
  after insert or update of status on public.contracts
  for each row execute function public.sync_property_status_from_contract();

-- =====================================================================
-- Visibilidad mientras la solicitud está pendiente.
-- El inquilino ve la propiedad (aunque no esté publicada), a su dueño y a
-- quien envió la solicitud; quien gestiona contratos ve al inquilino.
-- Se repite el cuerpo completo de cada función con la cláusula nueva al final.
-- =====================================================================

create or replace function public.can_view_property(p_property_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from properties
    where id = p_property_id and status = 'publicada'
  ) or is_property_member(p_property_id)
  or exists (
    select 1 from contracts
    where property_id = p_property_id and tenant_id = (select auth.uid())
  )
  or exists (
    select 1 from property_managers
    where property_id = p_property_id
      and manager_id = (select auth.uid())
      and status = 'pendiente'
  )
  or exists (
    select 1 from contract_requests
    where property_id = p_property_id
      and tenant_id = (select auth.uid())
      and status = 'pendiente'
  );
$$;

create or replace function public.can_view_user(p_user_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  -- Dueño de una propiedad publicada (contacto del catálogo)
  select exists (
    select 1 from properties
    where owner_id = p_user_id and status = 'publicada'
  )
  -- Contraparte de un contrato
  or exists (
    select 1
    from contracts c
    join properties p on p.id = c.property_id
    where (c.tenant_id = p_user_id and p.owner_id = (select auth.uid()))
       or (p.owner_id = p_user_id and c.tenant_id = (select auth.uid()))
  )
  -- Gestor, en cualquier estado, de una propiedad del lector
  or exists (
    select 1
    from property_managers pm
    join properties p on p.id = pm.property_id
    where pm.manager_id = p_user_id and p.owner_id = (select auth.uid())
  )
  -- Gestor activo de una propiedad donde el lector es gestor activo o inquilino
  or exists (
    select 1
    from property_managers pm
    where pm.manager_id = p_user_id
      and pm.status = 'activo'
      and (
        exists (
          select 1 from property_managers me
          where me.property_id = pm.property_id
            and me.manager_id = (select auth.uid())
            and me.status = 'activo'
        ) or exists (
          select 1 from contracts c
          where c.property_id = pm.property_id and c.tenant_id = (select auth.uid())
        )
      )
  )
  -- Dueño (también con invitación pendiente) o inquilino de una propiedad donde el lector es gestor
  or exists (
    select 1
    from property_managers me
    join properties p on p.id = me.property_id
    where me.manager_id = (select auth.uid())
      and (
        (me.status in ('pendiente', 'activo') and p.owner_id = p_user_id)
        or (me.status = 'activo' and exists (
          select 1 from contracts c
          where c.property_id = p.id and c.tenant_id = p_user_id
        ))
      )
  )
  -- Solicitud de contrato pendiente: el inquilino ve al dueño y a quien la envió
  or exists (
    select 1
    from contract_requests r
    join properties p on p.id = r.property_id
    where r.tenant_id = (select auth.uid())
      and r.status = 'pendiente'
      and (p.owner_id = p_user_id or r.requested_by = p_user_id)
  )
  -- y quien gestiona contratos en la propiedad ve al inquilino
  or exists (
    select 1
    from contract_requests r
    where r.tenant_id = p_user_id
      and r.status = 'pendiente'
      and has_property_permission(r.property_id, 'contrato')
  );
$$;
