-- Catálogos: lectura para usuarios autenticados y sin escritura desde el cliente,
-- porque se cargan por migración. locations es la excepción: se crea al publicar una propiedad.

-- Plans
create policy "Authenticated users can view plans"
on public.plans for select
to authenticated
using (true);

-- Property manager roles
create policy "Authenticated users can view manager roles"
on public.property_manager_roles for select
to authenticated
using (true);

-- Locations: lectura pública, porque es parte del catálogo de propiedades publicadas
create policy "Anyone can view locations"
on public.locations for select
to anon, authenticated
using (true);

create policy "Authenticated users can create locations"
on public.locations for insert
to authenticated
with check (true);
