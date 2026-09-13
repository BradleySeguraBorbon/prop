-- Tipos
create type public.subscription_status as enum ('activa', 'vencida', 'cancelada');
create type public.transaction_type as enum ('suscripcion', 'destacado');
create type public.payment_status as enum ('pendiente', 'completado', 'fallido');

-- Subscriptions
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id),
  owner_id uuid not null references public.users(id),
  start_date timestamptz not null default now(),
  end_date timestamptz not null,
  status public.subscription_status not null default 'activa',
  created_at timestamptz not null default now()
);

-- Transactions
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  subscription_id uuid references public.subscriptions(id),
  user_id uuid not null references public.users(id),
  type public.transaction_type not null,
  amount numeric(10,2) not null,
  payment_status public.payment_status not null default 'pendiente',
  gateway_reference text,
  created_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
alter table public.transactions enable row level security;