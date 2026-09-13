-- Tipo para el rol de usuario
create type public.user_role as enum ('propietario', 'inquilino');

-- Plans
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10,2) not null,
  billing_days_interval integer not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Locations
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  country text not null,
  admin_area_1 text,
  admin_area_2 text,
  admin_area_3 text,
  locality text,
  address_line text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  google_place_id text,
  formatted_address text,
  created_at timestamptz not null default now()
);

-- Users: perfil ligado a auth.users
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  last_name text not null,
  phone text,
  role public.user_role not null,
  profile_photo text,
  created_at timestamptz not null default now()
);

-- RLS explícita (reproducible aunque el toggle del dashboard cambie)
alter table public.plans enable row level security;
alter table public.locations enable row level security;
alter table public.users enable row level security;

-- Trigger: crea el perfil en public.users cuando se registra alguien en auth.users
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, name, last_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'inquilino')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();