-- =====================================================================
-- Escenario de prueba para los inicios de la app
-- Ejecutar en el SQL Editor de Supabase DESPUÉS de seed_test_data.sql.
-- No es una migración: son datos de desarrollo.
-- Si el escenario ya existe no hace nada; para recrearlo, ejecutar
-- primero la limpieza que está al final (comentada).
--
-- Qué debería ver cada cuenta:
--   propietario@prop.test
--     Métricas 3 · 1 · 2 (propiedades, ocupadas, disponibles).
--     Pendientes: pago atrasado, pago por confirmar y 2 tickets sin resolver.
--   mantenimiento@prop.test (activo, predeterminado de Apartamento centro)
--     Métricas 1 · 1 · 1 (a su cargo, abiertos, visitas hoy).
--     Pendientes: visita de hoy y 1 ticket sin asignar.
--   coadmin@prop.test (activo en Apartamento centro, invitado a Casa familiar)
--     Métricas 1 · 0 · 0. Pendientes: 1 invitación y 1 ticket sin asignar.
--   inquilino@prop.test (contrato activo en Apartamento centro)
--     Pestaña Contrato, "Pago atrasado", próximo pago el día 5 del mes
--     siguiente, contador de 2 tickets y actividad reciente.
--     Para ver el inicio sin contrato, usar buscador@prop.test (no se toca
--     en este escenario) o el bloque opcional al final.
-- =====================================================================

do $$
declare
  v_owner uuid;
  v_tenant uuid;
  v_maintenance uuid;
  v_coadmin uuid;
  v_loc_san_isidro uuid;
  v_loc_buenos_aires uuid;
  v_loc_cortes uuid;
  v_apartment uuid;
  v_house uuid;
  v_contract uuid;
  v_leak uuid;
  v_noise uuid;
  -- "Hoy" en hora de Costa Rica, no la del servidor (normalmente UTC): current_date
  -- ya puede ser mañana en el servidor mientras aquí sigue siendo hoy en la noche.
  v_today date := (now() at time zone 'America/Costa_Rica')::date;
  v_month date;
begin
  v_month := date_trunc('month', v_today)::date;
  select id into v_owner from auth.users where email = 'propietario@prop.test';
  select id into v_tenant from auth.users where email = 'inquilino@prop.test';
  select id into v_maintenance from auth.users where email = 'mantenimiento@prop.test';
  select id into v_coadmin from auth.users where email = 'coadmin@prop.test';

  if v_owner is null or v_tenant is null or v_maintenance is null or v_coadmin is null then
    raise exception 'Faltan las cuentas de prueba: ejecutar primero seed_test_data.sql';
  end if;

  if exists (select 1 from properties where owner_id = v_owner and title = 'Apartamento centro') then
    raise notice 'El escenario ya existe: no se crea de nuevo';
    return;
  end if;

  select id into v_loc_san_isidro from locations where locality = 'San Isidro de El General' limit 1;
  select id into v_loc_buenos_aires from locations where locality = 'Buenos Aires' limit 1;
  select id into v_loc_cortes from locations where locality = 'Ciudad Cortés' limit 1;

  -- Propiedades: una ocupada y dos publicadas. Dos entran en el plan Pro (límite 3).
  insert into properties (location_id, owner_id, title, description, type, capacity, monthly_price, status, published_at, is_managed)
  values (v_loc_san_isidro, v_owner, 'Apartamento centro', 'Apartamento de dos habitaciones a dos cuadras del parque.',
          'apartamento', 2, 220000, 'ocupada', now() - interval '4 months', true)
  returning id into v_apartment;

  insert into properties (location_id, owner_id, title, description, type, capacity, monthly_price, status, published_at, is_managed)
  values (v_loc_buenos_aires, v_owner, 'Casa familiar', 'Casa de tres habitaciones con patio y cochera.',
          'casa', 5, 310000, 'publicada', now() - interval '10 days', true)
  returning id into v_house;

  insert into properties (location_id, owner_id, title, description, type, capacity, monthly_price, status, published_at, is_managed)
  values (v_loc_cortes, v_owner, 'Cuarto independiente', 'Cuarto con baño privado y entrada independiente.',
          'cuarto', 1, 95000, 'publicada', now() - interval '3 days', false);

  -- Contrato activo del inquilino: empezó hace tres meses, paga el día 5
  insert into contracts (property_id, tenant_id, start_date, end_date, monthly_amount, payment_day)
  values (v_apartment, v_tenant, (v_month - interval '3 months')::date, (v_month + interval '9 months')::date, 220000, 5)
  returning id into v_contract;

  -- Pagos: dos meses atrás pagado, el mes pasado vencido sin pagar, este mes avisado por el inquilino.
  -- Se insertan pendientes y luego se actualizan, para que el trigger registre los eventos.
  insert into payments (contract_id, billing_month, amount, due_date)
  values
    (v_contract, (v_month - interval '2 months')::date, 220000, (v_month - interval '2 months')::date + 4),
    (v_contract, (v_month - interval '1 month')::date, 220000, (v_month - interval '1 month')::date + 4),
    (v_contract, v_month, 220000, v_month + 4);

  update payments set status = 'pagado', paid_at = (v_month - interval '2 months')::date + 3
  where contract_id = v_contract and billing_month = (v_month - interval '2 months')::date;

  update payments set status = 'por_confirmar', reference = 'SINPE 12345678'
  where contract_id = v_contract and billing_month = v_month;

  -- Ticket sin responsable: se crea antes de asignar gestores, así el trigger no lo asigna
  insert into tickets (contract_id, title, category, priority, description, reporter_id)
  values (v_contract, 'Ruido de vecinos', 'convivencia', 'media', 'Música alta después de las 10 p. m.', v_tenant)
  returning id into v_noise;

  -- Gestores: mantenimiento activo y predeterminado; coadministrador activo aquí e invitado a la casa
  insert into property_managers (property_id, manager_id, role_id, status, is_default, responded_at)
  values
    (v_apartment, v_maintenance, 'mantenimiento', 'activo', true, now() - interval '20 days'),
    (v_apartment, v_coadmin, 'coadministrador', 'activo', false, now() - interval '20 days'),
    (v_house, v_coadmin, 'coadministrador', 'pendiente', false, null);

  -- Ticket que el trigger asigna al gestor predeterminado (mantenimiento)
  insert into tickets (contract_id, title, category, priority, description, reporter_id)
  values (v_contract, 'Fuga en el baño', 'mantenimiento', 'alta', 'Gotea el tubo debajo del lavamanos.', v_tenant)
  returning id into v_leak;

  -- El gestor lo pone en progreso y agenda la visita para hoy (el trigger actualiza el ticket)
  insert into ticket_updates (ticket_id, author_id, body, new_status, scheduled_for)
  values (v_leak, v_maintenance, 'Paso hoy en la tarde a revisarlo.', 'en_progreso', v_today);

  -- Todo lo anterior ocurre en la misma transacción y comparte la hora.
  -- Se reparten las fechas de la bitácora para que la actividad reciente tenga un orden realista.
  update contract_events set created_at = case
      when event_code = 'contract.created' then (v_month - interval '3 months')::timestamptz
      when event_code = 'payment.paid' then ((v_month - interval '2 months')::date + 3)::timestamptz
      when event_code = 'ticket.created' and related_id = v_noise then now() - interval '5 days'
      when event_code = 'ticket.created' and related_id = v_leak then now() - interval '2 days'
      when event_code = 'payment.reported' then now() - interval '1 day'
      when event_code = 'ticket.status_changed' then now() - interval '3 hours'
      else created_at
    end
  where contract_id = v_contract;

  update tickets set created_at = now() - interval '5 days' where id = v_noise;
  update tickets set created_at = now() - interval '2 days' where id = v_leak;

  raise notice 'Escenario creado';
end $$;

-- Confirmación: propiedades, contrato, pagos, tickets y gestores del escenario
select 'propiedad' as tipo, p.title as detalle, p.status::text as estado
from properties p join auth.users au on au.id = p.owner_id
where au.email = 'propietario@prop.test'
union all
select 'pago', to_char(pa.billing_month, 'YYYY-MM') || ' vence ' || pa.due_date, pa.status::text
from payments pa join contracts c on c.id = pa.contract_id join auth.users au on au.id = c.tenant_id
where au.email = 'inquilino@prop.test'
union all
select 'ticket', t.title || coalesce(' → ' || u.name, ' (sin responsable)'), t.status::text
from tickets t
join contracts c on c.id = t.contract_id
join auth.users au on au.id = c.tenant_id
left join users u on u.id = t.assignee_id
where au.email = 'inquilino@prop.test'
union all
select 'gestor', u.name || ' en ' || p.title, pm.status::text
from property_managers pm join users u on u.id = pm.manager_id join properties p on p.id = pm.property_id
join auth.users au on au.id = p.owner_id
where au.email = 'propietario@prop.test';

-- ---------------------------------------------------------------------
-- Opcional: ver el inicio del inquilino SIN contrato.
-- Finaliza solo el contrato de este escenario (queda en la bitácora);
-- para volver, cambiar 'finalizado' por 'activo' y el filtro de estado al revés.
-- ---------------------------------------------------------------------
-- update contracts c set status = 'finalizado'
-- from properties p, auth.users owner_au, auth.users tenant_au
-- where p.id = c.property_id
--   and owner_au.id = p.owner_id and owner_au.email = 'propietario@prop.test'
--   and tenant_au.id = c.tenant_id and tenant_au.email = 'inquilino@prop.test'
--   and p.title = 'Apartamento centro'
--   and c.status = 'activo';

-- ---------------------------------------------------------------------
-- Limpieza: borra solo las tres propiedades de este escenario (por título,
-- del propietario de prueba) y lo que cuelga de ellas. No toca otras
-- propiedades de esa cuenta, ni cuentas, suscripción o ubicaciones.
-- La bitácora es inmutable en la app; esto es solo para datos de prueba.
-- Si alguna tiene reseñas o transacciones, falla sin borrar nada.
-- ---------------------------------------------------------------------
-- do $$
-- declare
--   v_properties uuid[];
--   v_contracts uuid[];
-- begin
--   select array_agg(p.id) into v_properties
--   from properties p join auth.users au on au.id = p.owner_id
--   where au.email = 'propietario@prop.test'
--     and p.title in ('Apartamento centro', 'Casa familiar', 'Cuarto independiente');
--
--   select array_agg(id) into v_contracts from contracts where property_id = any (v_properties);
--
--   delete from contract_events where contract_id = any (v_contracts);
--   delete from tickets where contract_id = any (v_contracts);   -- borra respuestas y adjuntos en cascada
--   delete from payments where contract_id = any (v_contracts);
--   delete from contracts where id = any (v_contracts);
--   delete from properties where id = any (v_properties);        -- borra fotos, gestores y guardados en cascada
--
--   raise notice 'Borradas % propiedades y % contratos del escenario',
--     coalesce(array_length(v_properties, 1), 0), coalesce(array_length(v_contracts, 1), 0);
-- end $$;
