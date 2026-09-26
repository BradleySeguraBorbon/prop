-- Se renombran las políticas existentes al inglés, como el resto, y se usa (select auth.uid()).
drop policy "Cualquiera puede ver fotos de propiedades" on storage.objects;
drop policy "Propietario sube fotos de su propiedad" on storage.objects;
drop policy "Propietario borra fotos de su propiedad" on storage.objects;
drop policy "Cualquiera puede ver fotos de perfil" on storage.objects;
drop policy "Usuario sube su propia foto de perfil" on storage.objects;
drop policy "Usuario actualiza su propia foto de perfil" on storage.objects;

-- =====================================================================
-- property-photos/{property_id}/{archivo}
-- La escritura usa has_property_permission: hoy equivale a solo el dueño.
-- =====================================================================

create policy "Anyone can view property photos"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'property-photos');

create policy "Owners can upload property photos"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'property-photos'
  and exists (
    select 1 from public.properties p
    where p.id::text = (storage.foldername(name))[1]
      and public.has_property_permission(p.id, 'propiedad')
  )
);

create policy "Owners can delete property photos"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'property-photos'
  and exists (
    select 1 from public.properties p
    where p.id::text = (storage.foldername(name))[1]
      and public.has_property_permission(p.id, 'propiedad')
  )
);

-- =====================================================================
-- profile-photos/{user_id}/{archivo}
-- =====================================================================

create policy "Anyone can view profile photos"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'profile-photos');

create policy "Users can upload their own profile photo"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can update their own profile photo"
on storage.objects for update
to authenticated
using (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- =====================================================================
-- ticket-attachments/{ticket_id}/{archivo}: bucket privado, se sirve con URLs firmadas
-- =====================================================================

create policy "Ticket participants can view attachments"
on storage.objects for select
to authenticated
using (
  bucket_id = 'ticket-attachments'
  and exists (
    select 1 from public.tickets t
    where t.id::text = (storage.foldername(name))[1]
      and public.can_view_ticket(t.id)
  )
);

create policy "Ticket participants can upload attachments"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'ticket-attachments'
  and exists (
    select 1 from public.tickets t
    where t.id::text = (storage.foldername(name))[1]
      and public.can_view_ticket(t.id)
  )
);

create policy "Uploaders can delete their ticket attachments"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'ticket-attachments'
  and owner_id = (select auth.uid())::text
);
