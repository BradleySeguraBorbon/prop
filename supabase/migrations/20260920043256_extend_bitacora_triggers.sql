-- Pagos: registrar cualquier cambio de estado (pagado, atrasado o corrección a pendiente)
-- El trigger payments_log ya escucha "update of status", solo cambia la función.
create or replace function public.log_payment_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into contract_events (contract_id, event_type, title, actor_id, related_id)
    values (
      new.contract_id, 'pago',
      case new.status
        when 'pagado'    then 'Pago registrado: '
        when 'atrasado'  then 'Pago atrasado: '
        when 'pendiente' then 'Pago marcado como pendiente: '
      end || to_char(new.billing_month, 'MM/YYYY'),
      auth.uid(), new.id
    );
  end if;
  return new;
end;
$$;

-- Tickets: agregar edición de prioridad y categoría
create or replace function public.log_ticket_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_changes text;
begin
  if tg_op = 'INSERT' then
    insert into contract_events (contract_id, event_type, title, description, actor_id, related_id)
    values (new.contract_id, 'ticket', 'Ticket creado: ' || new.title, new.description,
            coalesce(new.reporter_id, auth.uid()), new.id);
    return new;
  end if;

  -- Reasignación
  if new.assignee_id is distinct from old.assignee_id then
    insert into contract_events (contract_id, event_type, title, actor_id, related_id)
    values (
      new.contract_id, 'ticket',
      case when new.assignee_id is null then 'Ticket sin responsable: ' else 'Ticket asignado: ' end || new.title,
      auth.uid(), new.id
    );
  end if;

  -- Prioridad y categoría: solo los campos que cambiaron
  v_changes := concat_ws(E'\n',
    case when new.priority is distinct from old.priority
      then 'Prioridad: ' || old.priority::text || ' → ' || new.priority::text end,
    case when new.category is distinct from old.category
      then 'Categoría: ' || old.category::text || ' → ' || new.category::text end
  );

  if v_changes <> '' then
    insert into contract_events (contract_id, event_type, title, description, actor_id, related_id)
    values (new.contract_id, 'ticket', 'Ticket editado: ' || new.title, v_changes, auth.uid(), new.id);
  end if;

  return new;
end;
$$;

-- El trigger de tickets ahora también escucha prioridad y categoría
drop trigger if exists tickets_log on public.tickets;

create trigger tickets_log
  after insert or update of assignee_id, priority, category on public.tickets
  for each row execute function public.log_ticket_event();