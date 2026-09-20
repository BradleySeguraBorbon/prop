-- Tipo
create type public.manager_status as enum ('pendiente', 'activo', 'rechazado', 'revocado');

-- Catálogo de subroles (se carga aquí, no se edita desde la app)
create table public.property_manager_roles (
  id text primary key,
  name text not null,
  description text,
  permissions text[] not null default '{}'
);

insert into public.property_manager_roles (id, name, description, permissions) values
  ('mantenimiento',   'Mantenimiento',   'Atiende los tickets de la propiedad',                '{tickets}'),
  ('coadministrador', 'Coadministrador', 'Gestiona tickets, contrato y pagos de la propiedad', '{tickets,contrato,pagos}');

-- Asignación gestor <-> propiedad
create table public.property_managers (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  manager_id uuid not null references public.users(id) on delete cascade,
  role_id text not null references public.property_manager_roles(id),
  status public.manager_status not null default 'pendiente',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (property_id, manager_id)
);

create index property_managers_manager_idx on public.property_managers (manager_id);

alter table public.property_manager_roles enable row level security;
alter table public.property_managers enable row level security;

-- Solo cuentas de gestor pueden asignarse
create function public.check_manager_is_gestor()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.users where id = new.manager_id and role = 'gestor'
  ) then
    raise exception 'Solo cuentas de gestor pueden asignarse a una propiedad';
  end if;
  return new;
end;
$$;

create trigger property_managers_gestor_only
  before insert or update of manager_id on public.property_managers
  for each row execute function public.check_manager_is_gestor();

-- Función única de permisos para las políticas RLS
create function public.has_property_permission(p_property_id uuid, p_permission text)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from properties
    where id = p_property_id and owner_id = auth.uid()
  ) or exists (
    select 1
    from property_managers pm
    join property_manager_roles pmr on pmr.id = pm.role_id
    where pm.property_id = p_property_id
      and pm.manager_id = auth.uid()
      and pm.status = 'activo'
      and p_permission = any (pmr.permissions)
  );
$$;