-- =====================================================================
-- El gestor con una invitación pendiente ve la propiedad que lo invita
-- (y sus fotos), aunque no esté publicada, para decidir si acepta.
-- Es lo mismo que can_view_user ya permite con el dueño que lo invita.
-- Solo lectura: sus permisos siguen dependiendo de has_property_permission,
-- que exige la asignación activa.
-- =====================================================================

create or replace function public.can_view_property(p_property_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from properties
    where id = p_property_id and status = 'publicada'
  ) or is_property_member(p_property_id)
  or exists (
    select 1 from contracts
    where property_id = p_property_id and tenant_id = (select auth.uid())
  )
  or exists (
    select 1 from property_managers
    where property_id = p_property_id
      and manager_id = (select auth.uid())
      and status = 'pendiente'
  );
$$;
