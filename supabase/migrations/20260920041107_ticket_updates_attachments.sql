-- Tickets: autor, responsable y fecha comprometida
alter table public.tickets
  add column reporter_id uuid references public.users(id) default auth.uid(),
  add column assignee_id uuid references public.users(id),
  add column scheduled_for date,
  add column updated_at timestamptz not null default now();

-- Respuestas
create table public.ticket_updates (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid not null references public.users(id) default auth.uid(),
  body text,
  new_status public.ticket_status,
  scheduled_for date,
  created_at timestamptz not null default now(),
  check (body is not null or new_status is not null or scheduled_for is not null)
);

-- Imágenes (del reporte o de una respuesta)
create table public.ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  update_id uuid references public.ticket_updates(id) on delete cascade,
  storage_path text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Bitácora: quién lo hizo y a qué registro apunta
alter table public.contract_events
  add column actor_id uuid references public.users(id) default auth.uid(),
  add column related_id uuid;

alter table public.ticket_updates enable row level security;
alter table public.ticket_attachments enable row level security;

-- Bucket privado (políticas en la fase de RLS)
insert into storage.buckets (id, name, public)
values ('ticket-attachments', 'ticket-attachments', false);

-- Una respuesta actualiza el ticket y queda en bitácora
create function public.apply_ticket_update()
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

  insert into contract_events (contract_id, event_type, title, description, actor_id, related_id)
  values (
    v_contract,
    'ticket',
    case
      when new.new_status is not null
        then 'Ticket ' || replace(new.new_status::text, '_', ' ') || ': ' || v_title
      else 'Actualización de ticket: ' || v_title
    end,
    new.body,
    new.author_id,
    new.ticket_id
  );
  return new;
end;
$$;

create trigger ticket_updates_apply
  after insert on public.ticket_updates
  for each row execute function public.apply_ticket_update();

-- Creación y reasignación de tickets en bitácora
create function public.log_ticket_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into contract_events (contract_id, event_type, title, description, actor_id, related_id)
    values (new.contract_id, 'ticket', 'Ticket creado: ' || new.title, new.description,
            coalesce(new.reporter_id, auth.uid()), new.id);
  elsif new.assignee_id is distinct from old.assignee_id then
    insert into contract_events (contract_id, event_type, title, actor_id, related_id)
    values (new.contract_id, 'ticket', 'Ticket asignado: ' || new.title, auth.uid(), new.id);
  end if;
  return new;
end;
$$;

create trigger tickets_log
  after insert or update of assignee_id on public.tickets
  for each row execute function public.log_ticket_event();

-- Pagos registrados en bitácora
create function public.log_payment_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status = 'pagado' and old.status is distinct from 'pagado' then
    insert into contract_events (contract_id, event_type, title, actor_id, related_id)
    values (new.contract_id, 'pago',
            'Pago registrado: ' || to_char(new.billing_month, 'MM/YYYY'),
            auth.uid(), new.id);
  end if;
  return new;
end;
$$;

create trigger payments_log
  after update of status on public.payments
  for each row execute function public.log_payment_event();