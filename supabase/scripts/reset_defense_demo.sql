-- =====================================================================
-- Restaura la demo de la defensa (docs/defense-plan.md).
-- Ejecutar en el SQL Editor de Supabase después de cada ensayo.
-- No es una migración: son datos de prueba.
--
-- Borra lo que crea el recorrido: las solicitudes y contratos de
-- buscador@prop.test sobre "Cuarto independiente", con sus pagos, tickets,
-- bitácora y notificaciones, y la propiedad guardada. Deja la propiedad
-- publicada y dentro del plan, como antes de la demo.
-- No toca ninguna otra propiedad, contrato ni cuenta.
-- Las fotos de los tickets quedan en Storage sin referencia (no afecta la app).
-- =====================================================================

do $$
declare
  v_owner uuid;
  v_tenant uuid;
  v_property uuid;
  v_requests uuid[];
  v_contracts uuid[];
  v_tickets uuid[];
  v_payments uuid[];
  v_since timestamptz;
begin
  select id into v_owner from auth.users where email = 'propietario@prop.test';
  select id into v_tenant from auth.users where email = 'buscador@prop.test';
  select id into v_property from properties where owner_id = v_owner and title = 'Cuarto independiente';

  if v_owner is null or v_tenant is null or v_property is null then
    raise exception 'No se encontró la cuenta o la propiedad de la demo';
  end if;

  select array_agg(id), min(created_at) into v_requests, v_since
  from contract_requests where property_id = v_property and tenant_id = v_tenant;

  select array_agg(id) into v_contracts
  from contracts where property_id = v_property and tenant_id = v_tenant;

  select array_agg(id) into v_tickets from tickets where contract_id = any (v_contracts);
  select array_agg(id) into v_payments from payments where contract_id = any (v_contracts);

  -- Notificaciones de la demo: las ligadas a lo que se borra y, por si alguna no
  -- guarda la referencia, las de las cuentas de prueba posteriores a la primera solicitud
  delete from notifications
  where related_id = any (coalesce(v_requests, '{}') || coalesce(v_contracts, '{}') || coalesce(v_tickets, '{}') || coalesce(v_payments, '{}'))
     or (v_since is not null
         and created_at >= v_since
         and user_id in (select id from auth.users where email like '%@prop.test'));

  delete from contract_events where contract_id = any (v_contracts);
  delete from tickets where contract_id = any (v_contracts);          -- borra respuestas y adjuntos en cascada
  delete from payments where contract_id = any (v_contracts);
  delete from contract_requests where id = any (v_requests);
  delete from contracts where id = any (v_contracts);
  delete from user_saved_properties where user_id = v_tenant and property_id = v_property;

  -- Al crearse el contrato, un trigger la pasó a ocupada
  update properties set status = 'publicada' where id = v_property and status <> 'publicada';

  raise notice 'Demo restaurada: % solicitudes, % contratos y % tickets borrados',
    coalesce(array_length(v_requests, 1), 0), coalesce(array_length(v_contracts, 1), 0), coalesce(array_length(v_tickets, 1), 0);
end $$;

-- Confirmación: la propiedad debe estar publicada, en el plan y sin contratos de buscador
select p.title, p.status, p.is_managed,
       (select count(*) from contracts c join auth.users au on au.id = c.tenant_id
        where c.property_id = p.id and au.email = 'buscador@prop.test') as contratos_buscador
from properties p join auth.users au on au.id = p.owner_id
where au.email = 'propietario@prop.test' and p.title = 'Cuarto independiente';
