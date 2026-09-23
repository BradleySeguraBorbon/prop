-- Gestor que recibe por defecto los tickets nuevos de la propiedad
alter table public.property_managers
  add column is_default boolean not null default false;

-- Como máximo un predeterminado por propiedad, y solo si está activo
create unique index property_managers_default_idx
  on public.property_managers (property_id)
  where is_default and status = 'activo';

-- Al aceptar la invitación, el primer gestor activo con permiso de tickets
-- queda como predeterminado si la propiedad aún no tiene uno
create function public.set_default_manager()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status = 'activo' and old.status is distinct from 'activo'
     and exists (
       select 1 from property_manager_roles
       where id = new.role_id and 'tickets' = any (permissions)
     )
     and not exists (
       select 1 from property_managers
       where property_id = new.property_id and is_default and status = 'activo'
     )
  then
    new.is_default := true;
  end if;
  return new;
end;
$$;

create trigger property_managers_set_default
  before update of status on public.property_managers
  for each row execute function public.set_default_manager();

-- Un ticket nuevo se asigna al gestor predeterminado, si lo hay
create function public.set_ticket_default_assignee()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.assignee_id is null then
    select pm.manager_id into new.assignee_id
    from property_managers pm
    join contracts c on c.property_id = pm.property_id
    where c.id = new.contract_id
      and pm.is_default
      and pm.status = 'activo';
  end if;
  return new;
end;
$$;

create trigger tickets_set_default_assignee
  before insert on public.tickets
  for each row execute function public.set_ticket_default_assignee();