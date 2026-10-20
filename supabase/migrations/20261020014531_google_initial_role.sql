-- Inicio con Google (etapa 29). Una cuenta creada con Google llega sin rol elegido ni teléfono:
-- role_selected queda en false hasta que el usuario completa su perfil con set_initial_role.

alter table public.users
  add column role_selected boolean not null default true;

comment on column public.users.role_selected is
  'false mientras una cuenta creada con un proveedor externo (Google) no completa su perfil';

-- Se repiten security definer y search_path: create or replace restablece los atributos no indicados.
-- Google trae given_name y family_name en lugar de name y last_name.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, name, last_name, phone, role, role_selected)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'given_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', new.raw_user_meta_data->>'family_name', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'inquilino'),
    coalesce(new.raw_app_meta_data->>'provider', 'email') = 'email'
  );
  return new;
end;
$$;

-- Completa el perfil de una cuenta de Google: rol, nombre, apellido y teléfono, una sola vez.
-- El rol no tiene grant de columna, así que solo cambia por aquí.
create function public.set_initial_role(
  p_role public.user_role,
  p_name text,
  p_last_name text,
  p_phone text
)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_role not in ('inquilino', 'propietario', 'gestor')
     or coalesce(trim(p_name), '') = ''
     or coalesce(trim(p_last_name), '') = ''
     or coalesce(p_phone, '') !~ '^\+506[0-9]{8}$' then
    raise exception 'VALIDATION_FAILED';
  end if;

  update public.users
  set role = p_role,
      name = trim(p_name),
      last_name = trim(p_last_name),
      phone = p_phone,
      role_selected = true
  where id = (select auth.uid())
    and not role_selected;

  if not found then
    raise exception 'ROLE_ALREADY_SET';
  end if;
end;
$$;

revoke execute on function public.set_initial_role(public.user_role, text, text, text) from public, anon;
grant execute on function public.set_initial_role(public.user_role, text, text, text) to authenticated;
