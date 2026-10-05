-- =====================================================================
-- Los tickets solo se escriben mientras el contrato está activo.
-- Hasta ahora lo impedía solo la app: la base solo pedía permiso y plan
-- vigente. Con un contrato finalizado o cancelado, los tickets quedan en
-- solo lectura. Los pagos no se tocan: las cuotas que quedan al finalizar
-- (el mes en curso y las anteriores) pueden seguir avisándose y cerrándose.
-- Igual que el plan, es independiente de has_property_permission.
-- =====================================================================

-- Contrato activo (no mira el plan: eso lo hace is_contract_active)
create function public.is_contract_open(p_contract_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from contracts c
    where c.id = p_contract_id and c.status = 'activo'
  );
$$;

-- Contrato activo del ticket
create function public.is_ticket_open(p_ticket_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from tickets t
    where t.id = p_ticket_id and is_contract_open(t.contract_id)
  );
$$;

revoke execute on function public.is_contract_open(uuid) from public, anon;
grant execute on function public.is_contract_open(uuid) to authenticated;

revoke execute on function public.is_ticket_open(uuid) from public, anon;
grant execute on function public.is_ticket_open(uuid) to authenticated;

-- Las políticas restrictivas se suman a las de permiso y a las del plan
create policy "Ticket inserts require an open contract"
on public.tickets as restrictive for insert
to authenticated
with check (public.is_contract_open(contract_id));

create policy "Ticket updates require an open contract"
on public.tickets as restrictive for update
to authenticated
using (true)
with check (public.is_contract_open(contract_id));

create policy "Ticket update inserts require an open contract"
on public.ticket_updates as restrictive for insert
to authenticated
with check (public.is_ticket_open(ticket_id));

create policy "Ticket attachment inserts require an open contract"
on public.ticket_attachments as restrictive for insert
to authenticated
with check (public.is_ticket_open(ticket_id));
