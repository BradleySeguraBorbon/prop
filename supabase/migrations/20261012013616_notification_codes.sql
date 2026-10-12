-- =====================================================================
-- Notificaciones dentro de la app, con códigos en vez de frases (como la
-- bitácora): la base guarda qué pasó y con qué datos; la app arma el texto
-- en el idioma del usuario. Las generan triggers, nunca el cliente.
--
-- Son avisos temporales: duran 7 días. El historial permanente es la
-- bitácora (contract_events), así la tabla no crece sin límite.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabla: code + data. Las filas anteriores (si las hay) conservan su título.
-- ---------------------------------------------------------------------
alter table public.notifications
  alter column title drop not null,
  add column code text,
  add column data jsonb,
  add constraint notifications_title_or_code check (title is not null or code is not null);

-- Lista y contador de cada usuario; el borrado diario va por fecha
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_created_idx on public.notifications (created_at);

-- ---------------------------------------------------------------------
-- Plazo de 7 días: lo vencido deja de verse (y de contar) al instante,
-- aunque el borrado diario todavía no haya pasado.
-- ---------------------------------------------------------------------
drop policy "Users can view their notifications" on public.notifications;

create policy "Users can view their notifications"
on public.notifications for select
to authenticated
using (
  user_id = (select auth.uid())
  and created_at > now() - interval '7 days'
);

-- Borrado diario a las 3:00 de Costa Rica (9:00 UTC). Corre dentro de la
-- base: no gasta invocaciones ni egress. Con el mismo nombre se reemplaza.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'purge-old-notifications',
  '0 9 * * *',
  $job$delete from public.notifications where created_at < now() - interval '7 days'$job$
);

-- ---------------------------------------------------------------------
-- Funciones internas: solo las usan los triggers de este archivo
-- ---------------------------------------------------------------------

-- Nombre completo para los textos ("María Jiménez te invita…")
create function public.user_full_name(p_user_id uuid)
returns text
language sql stable
security definer set search_path = public
as $$
  select name || ' ' || last_name from users where id = p_user_id;
$$;

-- Dueño y gestores activos cuyo subrol incluye el permiso: los mismos que
-- has_property_permission deja pasar, pero vistos desde el contrato.
create function public.contract_property_members(p_contract_id uuid, p_permission text)
returns setof uuid
language sql stable
security definer set search_path = public
as $$
  select p.owner_id
  from contracts c
  join properties p on p.id = c.property_id
  where c.id = p_contract_id
  union
  select pm.manager_id
  from contracts c
  join property_managers pm on pm.property_id = c.property_id and pm.status = 'activo'
  join property_manager_roles pmr on pmr.id = pm.role_id
  where c.id = p_contract_id
    and p_permission = any (pmr.permissions);
$$;

-- Crea una notificación. Quien hizo la acción no se notifica a sí mismo.
create function public.notify(
  p_user_id uuid,
  p_type public.notification_type,
  p_code text,
  p_data jsonb,
  p_related_type text,
  p_related_id uuid
)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_user_id is null or p_user_id = (select auth.uid()) then
    return;
  end if;

  insert into notifications (user_id, type, code, data, related_type, related_id)
  values (p_user_id, p_type, p_code, jsonb_strip_nulls(p_data), p_related_type, p_related_id);
end;
$$;

revoke execute on function public.user_full_name(uuid) from public, anon, authenticated;
revoke execute on function public.contract_property_members(uuid, text) from public, anon, authenticated;
revoke execute on function public.notify(uuid, public.notification_type, text, jsonb, text, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Desde la bitácora: tickets, pagos y contrato. Cada evento con código
-- avisa a quien le corresponde; la bitácora sigue siendo el historial.
-- ---------------------------------------------------------------------
create function public.notify_contract_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_tenant uuid;
  v_owner uuid;
  v_title text;
  v_reporter uuid;
  v_assignee uuid;
  v_ticket jsonb;
  v_data jsonb;
  v_user uuid;
begin
  if new.event_code is null then
    return new;
  end if;

  select c.tenant_id, p.owner_id, p.title into v_tenant, v_owner, v_title
  from contracts c
  join properties p on p.id = c.property_id
  where c.id = new.contract_id;

  v_data := jsonb_build_object(
    'contract_id', new.contract_id,
    'property_title', v_title,
    'actor_name', public.user_full_name(new.actor_id)
  );

  if new.event_type = 'ticket' then
    select t.reporter_id, t.assignee_id, jsonb_build_object('ticket_number', t.number, 'ticket_title', t.title)
    into v_reporter, v_assignee, v_ticket
    from tickets t
    where t.id = new.related_id;
    v_data := v_data || coalesce(v_ticket, '{}');

    if new.event_code = 'ticket.created' then
      -- Dueño y gestores con tickets, y el inquilino si no lo creó él
      for v_user in
        select public.contract_property_members(new.contract_id, 'tickets')
        union select v_tenant
      loop
        perform public.notify(v_user, 'ticket', 'ticket.created', v_data, 'ticket', new.related_id);
      end loop;
    elsif new.event_code = 'ticket.assigned' then
      perform public.notify(v_assignee, 'ticket', 'ticket.assigned', v_data, 'ticket', new.related_id);
    elsif new.event_code in ('ticket.status_changed', 'ticket.updated') then
      v_data := v_data || jsonb_build_object('status', new.event_data ->> 'status');
      for v_user in
        select distinct u from unnest(array[v_reporter, v_assignee, v_owner]) as u
      loop
        perform public.notify(v_user, 'ticket', 'ticket.updated', v_data, 'ticket', new.related_id);
      end loop;
    end if;

  elsif new.event_type = 'pago' then
    v_data := v_data || jsonb_build_object('month', new.event_data ->> 'month');

    if new.event_code = 'payment.reported' then
      for v_user in select public.contract_property_members(new.contract_id, 'pagos') loop
        perform public.notify(v_user, 'pago', 'payment.reported', v_data, 'payment', new.related_id);
      end loop;
    elsif new.event_code in ('payment.paid', 'payment.pending', 'payment.overdue') then
      perform public.notify(v_tenant, 'pago', new.event_code, v_data, 'payment', new.related_id);
    end if;

  elsif new.event_code = 'contract.status_changed'
        and new.event_data ->> 'to' in ('finalizado', 'cancelado') then
    -- Al finalizar, el texto invita a reseñar
    v_data := v_data || jsonb_build_object('status', new.event_data ->> 'to');
    perform public.notify(v_tenant, 'contrato', 'contract.ended', v_data, 'contract', new.contract_id);
    perform public.notify(v_owner, 'contrato', 'contract.ended', v_data, 'contract', new.contract_id);

  elsif new.event_code = 'contract.edited' then
    perform public.notify(v_tenant, 'contrato', 'contract.edited', v_data, 'contract', new.contract_id);
  end if;

  return new;
end;
$$;

create trigger contract_events_notify
  after insert on public.contract_events
  for each row execute function public.notify_contract_event();

-- ---------------------------------------------------------------------
-- Solicitudes de contrato: recibida (inquilino), aceptada o rechazada
-- (quien la envió) y cancelada (inquilino)
-- ---------------------------------------------------------------------
create function public.notify_contract_request()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_data jsonb;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  v_data := jsonb_build_object(
    'property_title', (select title from properties where id = new.property_id),
    'actor_name', public.user_full_name((select auth.uid())),
    'contract_id', new.contract_id,
    'reactivation', new.contract_id is not null and tg_op = 'INSERT'
  );

  if tg_op = 'INSERT' then
    perform public.notify(new.tenant_id, 'contrato', 'contract_request.received', v_data, 'contract_request', new.id);
  elsif new.status = 'aceptada' then
    perform public.notify(new.requested_by, 'contrato', 'contract_request.accepted', v_data, 'contract_request', new.id);
  elsif new.status = 'rechazada' then
    perform public.notify(new.requested_by, 'contrato', 'contract_request.rejected', v_data, 'contract_request', new.id);
  elsif new.status = 'cancelada' then
    perform public.notify(new.tenant_id, 'contrato', 'contract_request.cancelled', v_data, 'contract_request', new.id);
  end if;

  return new;
end;
$$;

create trigger contract_requests_notify
  after insert or update of status on public.contract_requests
  for each row execute function public.notify_contract_request();

-- ---------------------------------------------------------------------
-- Gestores: invitación (gestor) y su respuesta (dueño)
-- ---------------------------------------------------------------------
create function public.notify_property_manager()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_owner uuid;
  v_data jsonb;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  select owner_id, jsonb_build_object(
    'property_id', id,
    'property_title', title,
    'role_id', new.role_id,
    'actor_name', public.user_full_name((select auth.uid()))
  )
  into v_owner, v_data
  from properties where id = new.property_id;

  if new.status = 'pendiente' then
    -- Invitación nueva, o de nuevo tras un rechazo
    perform public.notify(new.manager_id, 'gestor', 'manager.invited', v_data, 'property_manager', new.id);
  elsif tg_op = 'UPDATE' and old.status = 'pendiente' and new.status = 'activo' then
    perform public.notify(v_owner, 'gestor', 'manager.accepted', v_data, 'property_manager', new.id);
  elsif tg_op = 'UPDATE' and old.status = 'pendiente' and new.status = 'rechazado' then
    perform public.notify(v_owner, 'gestor', 'manager.declined', v_data, 'property_manager', new.id);
  end if;

  return new;
end;
$$;

create trigger property_managers_notify
  after insert or update of status on public.property_managers
  for each row execute function public.notify_property_manager();

-- ---------------------------------------------------------------------
-- Reseñas: aviso al destinatario, sin el contenido (sigue la revelación mutua)
-- ---------------------------------------------------------------------
create function public.notify_review()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  perform public.notify(
    new.recipient_id, 'reseña', 'review.received',
    jsonb_build_object(
      'contract_id', new.contract_id,
      'property_title', (
        select p.title from contracts c join properties p on p.id = c.property_id
        where c.id = new.contract_id
      ),
      'actor_name', public.user_full_name(new.author_id)
    ),
    'review', new.id
  );
  return new;
end;
$$;

create trigger reviews_notify
  after insert on public.reviews
  for each row execute function public.notify_review();

-- ---------------------------------------------------------------------
-- profile-photos: cada uno borra sus fotos anteriores al cambiarla
-- ---------------------------------------------------------------------
create policy "Users can delete their own profile photo"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
