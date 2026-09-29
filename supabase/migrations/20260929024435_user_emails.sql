-- =====================================================================
-- Correo de otros usuarios.
-- El correo vive solo en auth.users (sin copia en public.users) y sigue la
-- misma visibilidad que el resto del perfil, teléfono incluido: can_view_user.
-- Así el dueño de una propiedad publicada es contactable desde el catálogo,
-- y el dueño ve el correo de sus gestores y del inquilino de sus contratos.
-- Los ids que el usuario no puede ver se omiten, sin error.
-- =====================================================================

create function public.get_user_emails(p_user_ids uuid[])
returns table (id uuid, email text)
language sql stable
security definer set search_path = public
as $$
  select au.id, au.email::text
  from auth.users au
  where au.id = any (p_user_ids)
    and (au.id = (select auth.uid()) or can_view_user(au.id));
$$;

-- anon también: el contacto del dueño es parte del catálogo público
revoke execute on function public.get_user_emails(uuid[]) from public;
grant execute on function public.get_user_emails(uuid[]) to anon, authenticated;
