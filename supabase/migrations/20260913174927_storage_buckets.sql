-- Buckets
insert into storage.buckets (id, name, public)
values
  ('property-photos', 'property-photos', true),
  ('profile-photos', 'profile-photos', true);

-- property-photos: cualquiera puede ver (bucket público ya lo permite, pero se declara explícito)
create policy "Cualquiera puede ver fotos de propiedades"
on storage.objects for select
using (bucket_id = 'property-photos');

-- Solo el dueño de la propiedad puede subir a su carpeta
create policy "Propietario sube fotos de su propiedad"
on storage.objects for insert
with check (
  bucket_id = 'property-photos'
  and exists (
    select 1 from public.properties
    where id::text = (storage.foldername(name))[1]
    and owner_id = auth.uid()
  )
);

-- Solo el dueño puede borrar fotos de su propiedad
create policy "Propietario borra fotos de su propiedad"
on storage.objects for delete
using (
  bucket_id = 'property-photos'
  and exists (
    select 1 from public.properties
    where id::text = (storage.foldername(name))[1]
    and owner_id = auth.uid()
  )
);

-- profile-photos: cualquiera puede ver
create policy "Cualquiera puede ver fotos de perfil"
on storage.objects for select
using (bucket_id = 'profile-photos');

-- Solo el propio usuario sube/reemplaza su foto de perfil
create policy "Usuario sube su propia foto de perfil"
on storage.objects for insert
with check (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Usuario actualiza su propia foto de perfil"
on storage.objects for update
using (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);