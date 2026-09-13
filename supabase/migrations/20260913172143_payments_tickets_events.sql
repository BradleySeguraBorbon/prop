-- Tipos
create type public.payment_record_status as enum ('pendiente', 'pagado', 'atrasado');
create type public.ticket_category as enum ('mantenimiento', 'pago', 'convivencia', 'otro');
create type public.ticket_priority as enum ('baja', 'media', 'alta');
create type public.ticket_status as enum ('abierto', 'en_progreso', 'resuelto');
create type public.contract_event_type as enum ('pago', 'ticket', 'evento');

-- Payments
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id),
  billing_month date not null,
  amount numeric(10,2) not null,
  due_date date not null,
  paid_at timestamptz,
  status public.payment_record_status not null default 'pendiente',
  unique (contract_id, billing_month)
);

-- Tickets
create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id),
  title text not null,
  category public.ticket_category not null,
  priority public.ticket_priority not null default 'media',
  status public.ticket_status not null default 'abierto',
  description text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- Contract events (bitácora)
create table public.contract_events (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id),
  event_type public.contract_event_type not null,
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

alter table public.payments enable row level security;
alter table public.tickets enable row level security;
alter table public.contract_events enable row level security;