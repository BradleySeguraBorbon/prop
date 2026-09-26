-- =====================================================================
-- Contract events (bitácora): inmutable, sin update ni delete.
-- Los eventos derivados los escriben triggers security definer, que no pasan por RLS;
-- desde el cliente solo entran los manuales ('evento').
-- =====================================================================

create policy "Tenant, owner and managers can view contract events"
on public.contract_events for select
to authenticated
using (public.can_view_contract(contract_id));

create policy "Owner and managers can add manual contract events"
on public.contract_events for insert
to authenticated
with check (
  event_type = 'evento'
  and actor_id = (select auth.uid())
  and public.has_contract_property_permission(contract_id, 'contrato')
);

-- =====================================================================
-- Reviews: sin update ni delete
-- =====================================================================

-- Rol de otra cuenta, sin depender de que RLS de users deje ver su fila
create function public.user_role_of(p_user_id uuid)
returns public.user_role
language sql stable
security definer set search_path = public
as $$
  select role from users where id = p_user_id;
$$;

revoke execute on function public.user_role_of(uuid) from public, anon;
grant execute on function public.user_role_of(uuid) to authenticated;

-- Solo las dos partes de un contrato finalizado, una sobre la otra
create policy "Contract parties can review each other"
on public.reviews for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1
    from public.contracts c
    join public.properties p on p.id = c.property_id
    where c.id = reviews.contract_id
      and c.status = 'finalizado'
      and (
        (c.tenant_id = reviews.author_id and p.owner_id = reviews.recipient_id)
        or (p.owner_id = reviews.author_id and c.tenant_id = reviews.recipient_id)
      )
  )
);

-- Autor y destinatario siempre. Además, un inquilino ve reseñas sobre propietarios
-- y un propietario ve reseñas sobre inquilinos; nadie ve reseñas sobre su mismo rol.
create policy "Users can view reviews by role"
on public.reviews for select
to authenticated
using (
  author_id = (select auth.uid())
  or recipient_id = (select auth.uid())
  or (
    (select public.user_role_of((select auth.uid()))) = 'inquilino'
    and public.user_role_of(recipient_id) = 'propietario'
  )
  or (
    (select public.user_role_of((select auth.uid()))) = 'propietario'
    and public.user_role_of(recipient_id) = 'inquilino'
  )
);
