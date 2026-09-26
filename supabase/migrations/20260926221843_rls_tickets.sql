create index tickets_contract_idx on public.tickets (contract_id);

-- =====================================================================
-- Funciones auxiliares
-- =====================================================================

-- Ve el ticket: inquilino del contrato, dueño o gestor activo con permiso 'tickets'
create function public.can_view_ticket(p_ticket_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from tickets t
    where t.id = p_ticket_id
      and has_contract_permission(t.contract_id, 'tickets')
  );
$$;

-- Gestiona el ticket (estado, fecha, responsable): dueño o gestor con permiso 'tickets', sin el inquilino
create function public.has_ticket_permission(p_ticket_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from tickets t
    where t.id = p_ticket_id
      and has_contract_property_permission(t.contract_id, 'tickets')
  );
$$;

revoke execute on function public.can_view_ticket(uuid) from public, anon;
grant execute on function public.can_view_ticket(uuid) to authenticated;

revoke execute on function public.has_ticket_permission(uuid) from public, anon;
grant execute on function public.has_ticket_permission(uuid) to authenticated;

-- =====================================================================
-- Tickets: sin delete
-- =====================================================================

create policy "Tenant, owner and managers can view tickets"
on public.tickets for select
to authenticated
using (public.has_contract_permission(contract_id, 'tickets'));

create policy "Tenant, owner and managers can create tickets"
on public.tickets for insert
to authenticated
with check (
  public.has_contract_permission(contract_id, 'tickets')
  and reporter_id = (select auth.uid())
);

create policy "Owner and managers can update tickets"
on public.tickets for update
to authenticated
using (public.has_contract_property_permission(contract_id, 'tickets'))
with check (public.has_contract_property_permission(contract_id, 'tickets'));

create policy "Tenants can update their open tickets"
on public.tickets for update
to authenticated
using (
  reporter_id = (select auth.uid())
  and status = 'abierto'
  and public.has_contract_permission(contract_id, 'tickets')
)
with check (
  reporter_id = (select auth.uid())
  and status = 'abierto'
  and public.has_contract_permission(contract_id, 'tickets')
);

-- Estado, fecha y resolución solo cambian por ticket_updates (trigger apply_ticket_update,
-- security definer), para que el cambio quede con autor y en bitácora.
-- Un revoke por columna no basta: authenticated tiene el privilegio a nivel de tabla.
revoke insert, update on public.tickets from anon, authenticated;
grant insert (id, contract_id, title, category, priority, description, reporter_id, assignee_id)
  on public.tickets to authenticated;
grant update (title, category, priority, description, assignee_id, updated_at)
  on public.tickets to authenticated;

-- Guardia de columnas del inquilino: la política no distingue columnas, así que
-- sin esto podría cambiar la prioridad o reasignar su ticket.
-- Al crear, se ignora el responsable que envíe, para que aplique el predeterminado:
-- su nombre se ordena antes de tickets_set_default_assignee.
create function public.guard_ticket_tenant_changes()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Operaciones sin sesión, o de quien sí gestiona tickets en la propiedad
  if (select auth.uid()) is null
     or has_contract_property_permission(new.contract_id, 'tickets')
  then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.assignee_id := null;
  elsif new.assignee_id is distinct from old.assignee_id
     or new.priority is distinct from old.priority
  then
    raise exception 'Solo el propietario o un gestor pueden cambiar la prioridad o el responsable';
  end if;

  return new;
end;
$$;

create trigger tickets_guard_tenant_changes
  before insert or update on public.tickets
  for each row execute function public.guard_ticket_tenant_changes();

-- =====================================================================
-- Ticket updates: inmutables (sin update ni delete).
-- El inquilino solo escribe mensajes; estado y fecha requieren permiso 'tickets'.
-- =====================================================================

create policy "Ticket participants can view updates"
on public.ticket_updates for select
to authenticated
using (public.can_view_ticket(ticket_id));

create policy "Ticket participants can post updates"
on public.ticket_updates for insert
to authenticated
with check (
  public.can_view_ticket(ticket_id)
  and author_id = (select auth.uid())
  and (
    (new_status is null and scheduled_for is null)
    or public.has_ticket_permission(ticket_id)
  )
);

-- =====================================================================
-- Ticket attachments: sin update ni delete.
-- Se validan contra el ticket padre, vengan del reporte inicial o de una respuesta.
-- =====================================================================

create policy "Ticket participants can view attachments"
on public.ticket_attachments for select
to authenticated
using (public.can_view_ticket(ticket_id));

create policy "Ticket participants can add attachments"
on public.ticket_attachments for insert
to authenticated
with check (
  public.can_view_ticket(ticket_id)
  and (
    update_id is null
    or exists (
      select 1 from public.ticket_updates u
      where u.id = ticket_attachments.update_id
        and u.ticket_id = ticket_attachments.ticket_id
    )
  )
);
