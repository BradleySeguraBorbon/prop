-- El registro envía el teléfono en los metadatos (formato +506XXXXXXXX);
-- el trigger ahora también lo guarda en public.users.
-- Se repiten security definer y search_path: create or replace restablece los atributos no indicados.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, name, last_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'inquilino')
  );
  return new;
end;
$$;
