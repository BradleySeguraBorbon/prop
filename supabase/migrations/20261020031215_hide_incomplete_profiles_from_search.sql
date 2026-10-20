-- Una cuenta de Google que no completó su perfil tiene el rol por defecto (inquilino) sin haberlo
-- elegido: la búsqueda por correo la ignora hasta que role_selected sea true.
-- Se repiten security definer y search_path: create or replace restablece los atributos no indicados.
create or replace function public.find_user_by_email(p_email text, p_role public.user_role)
returns table (id uuid, name text, last_name text, profile_photo text)
language sql stable
security definer set search_path = public
as $$
  select u.id, u.name, u.last_name, u.profile_photo
  from auth.users au
  join users u on u.id = au.id
  where lower(au.email) = lower(trim(p_email))
    and u.role = p_role
    and u.role_selected
    and p_role in ('gestor', 'inquilino')
    and (select auth.uid()) is not null;
$$;
