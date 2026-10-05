-- El número lo asigna tickets_set_number. El default solo evita que la columna
-- sea obligatoria al insertar desde el cliente, que no la puede enviar.
alter table public.tickets
  alter column number set default 0;

-- Largo de los textos: cortos y concretos, para que se lean completos en el
-- detalle del ticket y no desborden las tarjetas de la lista
alter table public.tickets
  add constraint tickets_title_length check (char_length(btrim(title)) between 1 and 60),
  add constraint tickets_description_length check (description is null or char_length(description) <= 280);

alter table public.ticket_updates
  add constraint ticket_updates_body_length check (body is null or char_length(body) <= 280);

-- Posibles responsables de los tickets de un contrato: gestores activos de la
-- propiedad con permiso 'tickets'. RLS no deja que un gestor vea las asignaciones
-- de los demás, por eso es security definer. Solo responde a quien gestiona tickets.
create function public.ticket_assignees(p_contract_id uuid)
returns table (id uuid, name text, last_name text)
language sql stable
security definer set search_path = public
as $$
  select u.id, u.name, u.last_name
  from contracts c
  join property_managers pm on pm.property_id = c.property_id and pm.status = 'activo'
  join property_manager_roles r on r.id = pm.role_id and 'tickets' = any (r.permissions)
  join users u on u.id = pm.manager_id
  where c.id = p_contract_id
    and has_contract_property_permission(p_contract_id, 'tickets')
  order by u.name, u.last_name;
$$;

revoke execute on function public.ticket_assignees(uuid) from public, anon;
grant execute on function public.ticket_assignees(uuid) to authenticated;
