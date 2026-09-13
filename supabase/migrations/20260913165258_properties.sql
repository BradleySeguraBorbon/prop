-- Tipos
create type public.property_type as enum ('cuarto', 'apartamento', 'casa');
create type public.property_status as enum ('inactiva', 'publicada', 'ocupada', 'pausada');

-- Properties
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id),
  owner_id uuid not null references public.users(id),
  title text not null,
  description text,
  type public.property_type not null,
  capacity integer not null check (capacity > 0),
  monthly_price numeric(10,2) not null,
  status public.property_status not null default 'inactiva',
  is_featured boolean not null default false,
  featured_until timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

-- Property photos
create table public.property_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  url text not null,
  sort_order integer not null default 0
);

alter table public.properties enable row level security;
alter table public.property_photos enable row level security;