-- Índices para las columnas que usan las políticas.
-- payments(contract_id) no necesita uno propio: el unique (contract_id, billing_month) ya lo cubre.
create index contracts_tenant_idx on public.contracts (tenant_id);
create index contracts_property_idx on public.contracts (property_id);

-- =====================================================================
-- Funciones auxiliares
-- =====================================================================

-- Inquilino del contrato, o dueño / gestor activo con el permiso indicado
create function public.has_contract_permission(p_contract_id uuid, p_permission text)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from contracts c
    where c.id = p_contract_id
      and (c.tenant_id = (select auth.uid()) or has_property_permission(c.property_id, p_permission))
  );
$$;

-- Solo dueño o gestor activo con el permiso indicado; el inquilino no entra.
-- Para las acciones que el inquilino no puede hacer (editar, gestionar pagos).
create function public.has_contract_property_permission(p_contract_id uuid, p_permission text)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from contracts c
    where c.id = p_contract_id
      and has_property_permission(c.property_id, p_permission)
  );
$$;

-- Lectura del contrato: inquilino, dueño o cualquier gestor activo (también el de mantenimiento)
create function public.can_view_contract(p_contract_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from contracts c
    where c.id = p_contract_id
      and (c.tenant_id = (select auth.uid()) or is_property_member(c.property_id))
  );
$$;

revoke execute on function public.has_contract_permission(uuid, text) from public, anon;
grant execute on function public.has_contract_permission(uuid, text) to authenticated;

revoke execute on function public.has_contract_property_permission(uuid, text) from public, anon;
grant execute on function public.has_contract_property_permission(uuid, text) to authenticated;

revoke execute on function public.can_view_contract(uuid) from public, anon;
grant execute on function public.can_view_contract(uuid) to authenticated;

-- =====================================================================
-- Contracts: sin delete
-- =====================================================================

create policy "Tenant, owner and managers can view contracts"
on public.contracts for select
to authenticated
using (tenant_id = (select auth.uid()) or public.is_property_member(property_id));

create policy "Owner and managers can create contracts"
on public.contracts for insert
to authenticated
with check (public.has_property_permission(property_id, 'contrato'));

create policy "Owner and managers can update contracts"
on public.contracts for update
to authenticated
using (public.has_property_permission(property_id, 'contrato'))
with check (public.has_property_permission(property_id, 'contrato'));

-- =====================================================================
-- Payments: sin delete.
-- El inquilino no actualiza directamente; su aviso pasa por report_payment.
-- =====================================================================

create policy "Tenant, owner and managers can view payments"
on public.payments for select
to authenticated
using (public.can_view_contract(contract_id));

create policy "Owner and managers can create payments"
on public.payments for insert
to authenticated
with check (public.has_contract_property_permission(contract_id, 'pagos'));

create policy "Owner and managers can update payments"
on public.payments for update
to authenticated
using (public.has_contract_property_permission(contract_id, 'pagos'))
with check (public.has_contract_property_permission(contract_id, 'pagos'));
