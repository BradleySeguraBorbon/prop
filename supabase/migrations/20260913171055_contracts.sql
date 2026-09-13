-- Tipo
create type public.contract_status as enum ('activo', 'finalizado', 'cancelado');

-- Contracts
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  tenant_id uuid not null references public.users(id),
  start_date date not null,
  end_date date,
  monthly_amount numeric(10,2) not null,
  payment_day integer not null check (payment_day between 1 and 28),
  status public.contract_status not null default 'activo',
  created_at timestamptz not null default now(),
  check (end_date is null or end_date > start_date)
);

alter table public.contracts enable row level security;