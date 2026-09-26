-- =====================================================================
-- Funciones auxiliares
-- Son security definer para no pasar por RLS: así las políticas que cruzan
-- tablas (properties <-> contracts <-> property_managers) no se llaman entre sí
-- en recursión infinita.
-- =====================================================================

-- Dueño o gestor activo de la propiedad, con cualquier subrol
create function public.is_property_member(p_property_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from properties
    where id = p_property_id and owner_id = (select auth.uid())
  ) or exists (
    select 1 from property_managers
    where property_id = p_property_id
      and manager_id = (select auth.uid())
      and status = 'activo'
  );
$$;

-- Propiedad visible: publicada, o el usuario es miembro o inquilino de algún contrato sobre ella
create function public.can_view_property(p_property_id uuid)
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
  );
$$;

-- Perfil de un tercero visible solo cuando hay relación con el lector
create function public.can_view_user(p_user_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  -- Dueño de una propiedad publicada (contacto del catálogo)
  select exists (
    select 1 from properties
    where owner_id = p_user_id and status = 'publicada'
  )
  -- Contraparte de un contrato
  or exists (
    select 1
    from contracts c
    join properties p on p.id = c.property_id
    where (c.tenant_id = p_user_id and p.owner_id = (select auth.uid()))
       or (p.owner_id = p_user_id and c.tenant_id = (select auth.uid()))
  )
  -- Gestor, en cualquier estado, de una propiedad del lector
  or exists (
    select 1
    from property_managers pm
    join properties p on p.id = pm.property_id
    where pm.manager_id = p_user_id and p.owner_id = (select auth.uid())
  )
  -- Gestor activo de una propiedad donde el lector es gestor activo o inquilino
  or exists (
    select 1
    from property_managers pm
    where pm.manager_id = p_user_id
      and pm.status = 'activo'
      and (
        exists (
          select 1 from property_managers me
          where me.property_id = pm.property_id
            and me.manager_id = (select auth.uid())
            and me.status = 'activo'
        ) or exists (
          select 1 from contracts c
          where c.property_id = pm.property_id and c.tenant_id = (select auth.uid())
        )
      )
  )
  -- Dueño (también con invitación pendiente) o inquilino de una propiedad donde el lector es gestor
  or exists (
    select 1
    from property_managers me
    join properties p on p.id = me.property_id
    where me.manager_id = (select auth.uid())
      and (
        (me.status in ('pendiente', 'activo') and p.owner_id = p_user_id)
        or (me.status = 'activo' and exists (
          select 1 from contracts c
          where c.property_id = p.id and c.tenant_id = p_user_id
        ))
      )
  );
$$;

-- Búsqueda de una cuenta por correo exacto, para invitar a un gestor o crear un contrato.
-- Solo devuelve datos básicos y solo de gestores o inquilinos; nunca lista cuentas.
create function public.find_user_by_email(p_email text, p_role public.user_role)
returns table (id uuid, name text, last_name text, profile_photo text)
language sql stable
security definer set search_path = public
as $$
  select u.id, u.name, u.last_name, u.profile_photo
  from auth.users au
  join users u on u.id = au.id
  where lower(au.email) = lower(trim(p_email))
    and u.role = p_role
    and p_role in ('gestor', 'inquilino')
    and (select auth.uid()) is not null;
$$;

revoke execute on function public.is_property_member(uuid) from public, anon;
grant execute on function public.is_property_member(uuid) to authenticated;

-- can_view_property y can_view_user también las evalúa anon (catálogo público)
revoke execute on function public.can_view_property(uuid) from public;
grant execute on function public.can_view_property(uuid) to anon, authenticated;

revoke execute on function public.can_view_user(uuid) from public;
grant execute on function public.can_view_user(uuid) to anon, authenticated;

revoke execute on function public.find_user_by_email(text, public.user_role) from public, anon;
grant execute on function public.find_user_by_email(text, public.user_role) to authenticated;

-- =====================================================================
-- Users
-- Sin insert (lo hace el trigger handle_new_user) ni delete (cascade desde auth.users).
-- =====================================================================

create policy "Users can view their own and related profiles"
on public.users for select
to anon, authenticated
using (id = (select auth.uid()) or public.can_view_user(id));

create policy "Users can update their own profile"
on public.users for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- RLS limita filas, no columnas: el rol de la cuenta no se cambia desde el cliente
revoke update on public.users from anon, authenticated;
grant update (name, last_name, phone, profile_photo) on public.users to authenticated;

-- =====================================================================
-- Properties
-- =====================================================================

create policy "Anyone can view visible properties"
on public.properties for select
to anon, authenticated
using (status = 'publicada' or public.can_view_property(id));

-- Crear propiedades siempre es del dueño: no hay fila previa contra la cual evaluar el permiso
create policy "Owners can create properties"
on public.properties for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.users
    where id = (select auth.uid()) and role = 'propietario'
  )
);

create policy "Owners can update properties"
on public.properties for update
to authenticated
using (public.has_property_permission(id, 'propiedad'))
with check (public.has_property_permission(id, 'propiedad'));

create policy "Owners can delete properties"
on public.properties for delete
to authenticated
using (public.has_property_permission(id, 'propiedad'));

-- La propiedad no se transfiere, y el destacado es de pago (lo activa el backend)
revoke insert, update on public.properties from anon, authenticated;
grant insert (id, location_id, owner_id, title, description, type, capacity, monthly_price, status, published_at)
  on public.properties to authenticated;
grant update (location_id, title, description, type, capacity, monthly_price, status, published_at)
  on public.properties to authenticated;

-- =====================================================================
-- Property photos: siguen la visibilidad de su propiedad
-- =====================================================================

create policy "Anyone can view photos of visible properties"
on public.property_photos for select
to anon, authenticated
using (public.can_view_property(property_id));

create policy "Owners can add property photos"
on public.property_photos for insert
to authenticated
with check (public.has_property_permission(property_id, 'propiedad'));

create policy "Owners can update property photos"
on public.property_photos for update
to authenticated
using (public.has_property_permission(property_id, 'propiedad'))
with check (public.has_property_permission(property_id, 'propiedad'));

create policy "Owners can delete property photos"
on public.property_photos for delete
to authenticated
using (public.has_property_permission(property_id, 'propiedad'));

-- =====================================================================
-- Subscriptions y transactions: solo lectura propia.
-- Las crea y actualiza el backend al confirmar el pago con la pasarela.
-- =====================================================================

create policy "Owners can view their subscriptions"
on public.subscriptions for select
to authenticated
using (owner_id = (select auth.uid()));

create policy "Users can view their transactions"
on public.transactions for select
to authenticated
using (user_id = (select auth.uid()));

-- =====================================================================
-- User saved properties
-- =====================================================================

create policy "Users can view their saved properties"
on public.user_saved_properties for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can save visible properties"
on public.user_saved_properties for insert
to authenticated
with check (user_id = (select auth.uid()) and public.can_view_property(property_id));

create policy "Users can remove their saved properties"
on public.user_saved_properties for delete
to authenticated
using (user_id = (select auth.uid()));

-- =====================================================================
-- Notifications: las insertan triggers o el backend; el usuario solo las marca como leídas
-- =====================================================================

create policy "Users can view their notifications"
on public.notifications for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can mark their notifications as read"
on public.notifications for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

revoke update on public.notifications from anon, authenticated;
grant update (is_read) on public.notifications to authenticated;

-- =====================================================================
-- Property managers
-- =====================================================================

-- check_manager_is_gestor lee users antes de que exista la asignación; con RLS el dueño
-- aún no tiene relación con el gestor y no vería su fila, así que toda invitación fallaría.
alter function public.check_manager_is_gestor() security definer set search_path = public;

create policy "Owners and managers can view assignments"
on public.property_managers for select
to authenticated
using (
  public.has_property_permission(property_id, 'propiedad')
  or manager_id = (select auth.uid())
);

-- Una invitación nace pendiente y sin ser predeterminada: la activa el gestor al aceptar
create policy "Owners can invite managers"
on public.property_managers for insert
to authenticated
with check (
  public.has_property_permission(property_id, 'propiedad')
  and status = 'pendiente'
  and not is_default
);

create policy "Owners can update assignments"
on public.property_managers for update
to authenticated
using (public.has_property_permission(property_id, 'propiedad'))
with check (public.has_property_permission(property_id, 'propiedad'));

create policy "Managers can respond to their invitations"
on public.property_managers for update
to authenticated
using (manager_id = (select auth.uid()) and status = 'pendiente')
with check (manager_id = (select auth.uid()) and status in ('activo', 'rechazado'));

create policy "Owners can remove managers"
on public.property_managers for delete
to authenticated
using (public.has_property_permission(property_id, 'propiedad'));

-- Guardia de columnas: la política del gestor no puede impedir que, al aceptar,
-- se cambie también role_id o is_default. Este trigger lo limita a cambiar el estado.
-- Su nombre se ordena antes de property_managers_set_default, así que evalúa
-- la fila tal como la envió el cliente, antes de que se asigne el predeterminado.
create function public.guard_property_manager_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Operaciones sin sesión (backend con service_role)
  if (select auth.uid()) is null then
    return new;
  end if;

  if has_property_permission(old.property_id, 'propiedad') then
    -- El dueño revoca o reinvita, pero no acepta ni rechaza en nombre del gestor
    if new.status is distinct from old.status and new.status in ('activo', 'rechazado') then
      raise exception 'Solo el gestor puede aceptar o rechazar la invitación';
    end if;
  else
    if new.property_id is distinct from old.property_id
       or new.manager_id is distinct from old.manager_id
       or new.role_id is distinct from old.role_id
       or new.is_default is distinct from old.is_default
       or new.created_at is distinct from old.created_at
    then
      raise exception 'Al responder la invitación solo se puede cambiar el estado';
    end if;
    new.responded_at := now();
  end if;

  return new;
end;
$$;

create trigger property_managers_guard_update
  before update on public.property_managers
  for each row execute function public.guard_property_manager_update();
