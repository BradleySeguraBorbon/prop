-- =====================================================================
-- Bitácora y errores con códigos en vez de frases, para que la app
-- los traduzca (i18n). La base guarda qué pasó y con qué datos;
-- la app arma el texto en el idioma del usuario.
-- =====================================================================

-- ---------------------------------------------------------------------
-- contract_events: event_code + event_data
-- Los eventos automáticos llevan código y datos, sin título.
-- Los manuales ('evento') conservan el título y la descripción que escribe
-- el usuario, y nunca llevan código (así no se puede fingir un evento del sistema).
-- Las filas anteriores conservan su título y quedan sin código.
-- ---------------------------------------------------------------------
alter table public.contract_events
  alter column title drop not null,
  add column event_code text,
  add column event_data jsonb,
  add constraint contract_events_event_code_check check (event_code in (
    'contract.created', 'contract.edited', 'contract.status_changed',
    'ticket.created', 'ticket.assigned', 'ticket.unassigned', 'ticket.edited',
    'ticket.status_changed', 'ticket.updated',
    'payment.paid', 'payment.overdue', 'payment.pending', 'payment.reported', 'payment.changed'
  )),
  add constraint contract_events_title_or_code check (title is not null or event_code is not null),
  add constraint contract_events_manual_has_no_code check (event_type <> 'evento' or (event_code is null and title is not null));

-- ---------------------------------------------------------------------
-- Contratos: creación, edición de términos y cambio de estado
-- ---------------------------------------------------------------------
create or replace function public.log_contract_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_changes jsonb := '{}';
begin
  if tg_op = 'INSERT' then
    insert into contract_events (contract_id, event_type, event_code, event_data, actor_id, related_id)
    values (
      new.id, 'contrato', 'contract.created',
      jsonb_build_object('monthly_amount', new.monthly_amount, 'payment_day', new.payment_day),
      auth.uid(), new.id
    );
    return new;
  end if;

  -- Edición de términos: solo los campos que cambiaron, con valor anterior y nuevo
  if new.monthly_amount is distinct from old.monthly_amount then
    v_changes := v_changes || jsonb_build_object('monthly_amount',
      jsonb_build_object('from', old.monthly_amount, 'to', new.monthly_amount));
  end if;
  if new.payment_day is distinct from old.payment_day then
    v_changes := v_changes || jsonb_build_object('payment_day',
      jsonb_build_object('from', old.payment_day, 'to', new.payment_day));
  end if;
  if new.start_date is distinct from old.start_date then
    v_changes := v_changes || jsonb_build_object('start_date',
      jsonb_build_object('from', old.start_date, 'to', new.start_date));
  end if;
  if new.end_date is distinct from old.end_date then
    v_changes := v_changes || jsonb_build_object('end_date',
      jsonb_build_object('from', old.end_date, 'to', new.end_date));
  end if;

  if v_changes <> '{}' then
    insert into contract_events (contract_id, event_type, event_code, event_data, actor_id, related_id)
    values (new.id, 'contrato', 'contract.edited', jsonb_build_object('changes', v_changes), auth.uid(), new.id);
  end if;

  if new.status is distinct from old.status then
    insert into contract_events (contract_id, event_type, event_code, event_data, actor_id, related_id)
    values (
      new.id, 'contrato', 'contract.status_changed',
      jsonb_build_object('from', old.status, 'to', new.status),
      auth.uid(), new.id
    );
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Tickets: creación, asignación y edición de prioridad o categoría.
-- La descripción del ticket es texto del usuario: se queda en description.
-- ---------------------------------------------------------------------
create or replace function public.log_ticket_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_changes jsonb := '{}';
begin
  if tg_op = 'INSERT' then
    insert into contract_events (contract_id, event_type, event_code, event_data, description, actor_id, related_id)
    values (
      new.contract_id, 'ticket', 'ticket.created',
      jsonb_build_object('ticket_title', new.title),
      new.description, coalesce(new.reporter_id, auth.uid()), new.id
    );
    return new;
  end if;

  if new.assignee_id is distinct from old.assignee_id then
    insert into contract_events (contract_id, event_type, event_code, event_data, actor_id, related_id)
    values (
      new.contract_id, 'ticket',
      case when new.assignee_id is null then 'ticket.unassigned' else 'ticket.assigned' end,
      jsonb_build_object('ticket_title', new.title, 'assignee_id', new.assignee_id),
      auth.uid(), new.id
    );
  end if;

  if new.priority is distinct from old.priority then
    v_changes := v_changes || jsonb_build_object('priority',
      jsonb_build_object('from', old.priority, 'to', new.priority));
  end if;
  if new.category is distinct from old.category then
    v_changes := v_changes || jsonb_build_object('category',
      jsonb_build_object('from', old.category, 'to', new.category));
  end if;

  if v_changes <> '{}' then
    insert into contract_events (contract_id, event_type, event_code, event_data, actor_id, related_id)
    values (
      new.contract_id, 'ticket', 'ticket.edited',
      jsonb_build_object('ticket_title', new.title, 'changes', v_changes),
      auth.uid(), new.id
    );
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Respuestas de ticket: actualizan el ticket y quedan en bitácora.
-- El mensaje de la respuesta es texto del usuario: se queda en description.
-- ---------------------------------------------------------------------
create or replace function public.apply_ticket_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_contract uuid;
  v_title text;
begin
  update tickets set
    status = coalesce(new.new_status, status),
    scheduled_for = coalesce(new.scheduled_for, scheduled_for),
    resolved_at = case
      when new.new_status = 'resuelto' then now()
      when new.new_status is not null then null
      else resolved_at
    end,
    updated_at = now()
  where id = new.ticket_id
  returning contract_id, title into v_contract, v_title;

  insert into contract_events (contract_id, event_type, event_code, event_data, description, actor_id, related_id)
  values (
    v_contract, 'ticket',
    case when new.new_status is not null then 'ticket.status_changed' else 'ticket.updated' end,
    jsonb_strip_nulls(jsonb_build_object(
      'ticket_title', v_title,
      'status', new.new_status,
      'scheduled_for', new.scheduled_for
    )),
    new.body, new.author_id, new.ticket_id
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Pagos: cualquier cambio de estado
-- ---------------------------------------------------------------------
create or replace function public.log_payment_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into contract_events (contract_id, event_type, event_code, event_data, actor_id, related_id)
    values (
      new.contract_id, 'pago',
      case new.status
        when 'pagado'        then 'payment.paid'
        when 'atrasado'      then 'payment.overdue'
        when 'pendiente'     then 'payment.pending'
        when 'por_confirmar' then 'payment.reported'
        else 'payment.changed'
      end,
      jsonb_build_object('month', to_char(new.billing_month, 'YYYY-MM'), 'status', new.status),
      auth.uid(), new.id
    );
  end if;
  return new;
end;
$$;

-- =====================================================================
-- Errores con código.
-- El mensaje es un código estable en MAYÚSCULAS y los datos van en detail
-- como JSON. El cliente los recibe en error.message y error.details
-- y los traduce. Se repiten security definer y search_path porque
-- create or replace restablece los atributos que no se indican.
-- =====================================================================

-- La cuenta invitada no es de tipo gestor
create or replace function public.check_manager_is_gestor()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.users where id = new.manager_id and role = 'gestor'
  ) then
    raise exception 'MANAGER_NOT_GESTOR';
  end if;
  return new;
end;
$$;

-- Respuesta a la invitación: el dueño no acepta ni rechaza, y el gestor solo cambia el estado
create or replace function public.guard_property_manager_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  if has_property_permission(old.property_id, 'propiedad') then
    if new.status is distinct from old.status and new.status in ('activo', 'rechazado') then
      raise exception 'INVITATION_RESPONSE_OWNER_FORBIDDEN';
    end if;
  else
    if new.property_id is distinct from old.property_id
       or new.manager_id is distinct from old.manager_id
       or new.role_id is distinct from old.role_id
       or new.is_default is distinct from old.is_default
       or new.created_at is distinct from old.created_at
    then
      raise exception 'INVITATION_RESPONSE_STATUS_ONLY';
    end if;
    new.responded_at := now();
  end if;

  return new;
end;
$$;

-- El inquilino no cambia prioridad ni responsable de su ticket
create or replace function public.guard_ticket_tenant_changes()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (select auth.uid()) is null
     or has_contract_property_permission(new.contract_id, 'tickets')
  then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.assignee_id := null;
  elsif new.assignee_id is distinct from old.assignee_id
     or new.priority is distinct from old.priority
  then
    raise exception 'TICKET_TENANT_FIELD_FORBIDDEN';
  end if;

  return new;
end;
$$;

-- Límite de propiedades gestionadas del plan
create or replace function public.check_unit_limit()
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

  perform 1 from users where id = new.owner_id for update;

  v_limit := owner_active_units(new.owner_id);
  if v_limit = 0 then
    raise exception 'PLAN_REQUIRED';
  end if;

  select count(*) into v_count
  from properties
  where owner_id = new.owner_id and is_managed and id <> new.id;

  if v_count + 1 > v_limit then
    raise exception 'PLAN_UNIT_LIMIT' using detail = jsonb_build_object('limit', v_limit)::text;
  end if;

  return new;
end;
$$;

-- Aviso de pago del inquilino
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
    raise exception 'PAYMENT_REPORT_NOT_ALLOWED';
  end if;
end;
$$;
