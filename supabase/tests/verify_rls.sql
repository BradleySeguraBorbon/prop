-- =====================================================================
-- Verificación de RLS de Prop
-- Ejecutar COMPLETO en el SQL Editor de Supabase (rol postgres).
-- Todo corre en una transacción que se descarta al final: no deja datos.
-- Los resultados (PASS / FAIL) salen en el mensaje de error final "Resultados RLS".
-- Si sale cualquier otro error, el script se detuvo antes; ese error indica dónde.
--
-- Requisito: haber ejecutado antes supabase/scripts/seed_test_data.sql
-- (crea las 4 cuentas de prueba que usa este script).
-- =====================================================================
begin;

-- 1. Cuentas de prueba, buscadas por correo
do $$
declare
  v_key text;
  v_email text;
  v_id uuid;
begin
  for v_key, v_email in
    select * from (values
      ('owner',   'propietario@prop.test'),
      ('tenant',  'inquilino@prop.test'),
      ('maint',   'mantenimiento@prop.test'),
      ('coadmin', 'coadmin@prop.test')
    ) as t (k, e)
  loop
    select id into v_id from auth.users where email = v_email;
    if v_id is null then
      raise exception 'Falta la cuenta %. Ejecutar primero supabase/scripts/seed_test_data.sql', v_email;
    end if;
    perform set_config('test.' || v_key, v_id::text, true);
  end loop;
end $$;

-- Helpers
create function pg_temp.uid(p_key text) returns uuid
language sql as $$ select current_setting('test.' || p_key)::uuid $$;

create function pg_temp.login(p_key text) returns void
language sql as $$
  select set_config('request.jwt.claims',
                    json_build_object('sub', pg_temp.uid(p_key), 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;

-- Los resultados se acumulan aquí y se muestran al final como mensaje de error,
-- porque el SQL Editor no muestra los RAISE NOTICE
create temp table test_results (ts timestamptz not null default clock_timestamp(), line text not null);
grant select, insert on test_results to public;

create function pg_temp.ok(p_name text, p_cond boolean) returns void
language sql as $$
  insert into test_results (line)
  values (case when p_cond then 'PASS' else 'FAIL' end || ' - ' || p_name);
$$;

-- 2. Datos de prueba (como postgres, sin RLS)
do $$
declare
  v_loc uuid; v_prop uuid; v_pub uuid; v_contract uuid; v_payment uuid; v_sub uuid;
begin
  -- Estado de plan controlado: solo una suscripción Pro (3 unidades) y ninguna
  -- propiedad del dueño gestionada, sin importar lo que ya haya en la base
  update subscriptions set status = 'cancelada' where owner_id = pg_temp.uid('owner');
  update properties set is_managed = false where owner_id = pg_temp.uid('owner');

  insert into subscriptions (plan_id, owner_id, end_date)
  select id, pg_temp.uid('owner'), now() + interval '30 days'
  from plans where name = 'Pro' and billing_days_interval = 30
  returning id into v_sub;

  insert into locations (country, locality) values ('CR', 'Pérez Zeledón') returning id into v_loc;

  insert into properties (location_id, owner_id, title, type, capacity, monthly_price, status)
  values (v_loc, pg_temp.uid('owner'), 'RLS ocupada', 'casa', 3, 200000, 'ocupada')
  returning id into v_prop;

  update properties set is_managed = true where id = v_prop;

  insert into properties (location_id, owner_id, title, type, capacity, monthly_price, status)
  values (v_loc, pg_temp.uid('owner'), 'RLS publicada', 'cuarto', 1, 90000, 'publicada')
  returning id into v_pub;

  insert into contracts (property_id, tenant_id, start_date, monthly_amount, payment_day)
  values (v_prop, pg_temp.uid('tenant'), current_date, 200000, 5)
  returning id into v_contract;

  insert into payments (contract_id, billing_month, amount, due_date)
  values (v_contract, date_trunc('month', current_date), 200000, current_date + 5)
  returning id into v_payment;

  insert into property_managers (property_id, manager_id, role_id, status) values
    (v_prop, pg_temp.uid('maint'),   'mantenimiento',   'activo'),
    (v_prop, pg_temp.uid('coadmin'), 'coadministrador', 'activo');

  perform set_config('test.prop', v_prop::text, true);
  perform set_config('test.pub', v_pub::text, true);
  perform set_config('test.contract', v_contract::text, true);
  perform set_config('test.payment', v_payment::text, true);
  perform set_config('test.sub', v_sub::text, true);
end $$;

-- =====================================================================
-- Caso 1: el gestor de mantenimiento ve el contrato, pero no lo edita ni toca pagos
-- =====================================================================
select pg_temp.login('maint');
do $$
declare n int;
begin
  perform pg_temp.ok('1. Mantenimiento ve el contrato',
    exists (select 1 from contracts where id = pg_temp.uid('contract')));

  update contracts set monthly_amount = 1 where id = pg_temp.uid('contract');
  get diagnostics n = row_count;
  perform pg_temp.ok('1. Mantenimiento no edita el contrato', n = 0);

  update payments set status = 'pagado' where id = pg_temp.uid('payment');
  get diagnostics n = row_count;
  perform pg_temp.ok('1. Mantenimiento no actualiza pagos', n = 0);

  begin
    insert into payments (contract_id, billing_month, amount, due_date)
    values (pg_temp.uid('contract'), '2099-01-01', 1, '2099-01-05');
    perform pg_temp.ok('1. Mantenimiento no crea pagos', false);
  exception when others then
    perform pg_temp.ok('1. Mantenimiento no crea pagos', true);
  end;
end $$;
reset role;

-- =====================================================================
-- Caso 2: el coadministrador edita contrato y pagos, pero no la propiedad
-- =====================================================================
select pg_temp.login('coadmin');
do $$
declare n int;
begin
  update contracts set payment_day = 10 where id = pg_temp.uid('contract');
  get diagnostics n = row_count;
  perform pg_temp.ok('2. Coadministrador edita el contrato', n = 1);

  update payments set amount = 210000 where id = pg_temp.uid('payment');
  get diagnostics n = row_count;
  perform pg_temp.ok('2. Coadministrador actualiza pagos', n = 1);

  update properties set title = 'hack' where id = pg_temp.uid('prop');
  get diagnostics n = row_count;
  perform pg_temp.ok('2. Coadministrador no edita la propiedad', n = 0);

  update properties set status = 'publicada' where id = pg_temp.uid('prop');
  get diagnostics n = row_count;
  perform pg_temp.ok('2. Coadministrador no publica la propiedad', n = 0);
end $$;
reset role;

-- =====================================================================
-- Caso 3: el inquilino crea tickets y responde, pero no cambia estado ni fecha
-- =====================================================================
select pg_temp.login('tenant');
do $$
declare v_ticket uuid;
begin
  insert into tickets (contract_id, title, category, reporter_id)
  values (pg_temp.uid('contract'), 'Fuga en el baño', 'mantenimiento', pg_temp.uid('tenant'))
  returning id into v_ticket;
  perform pg_temp.ok('3. Inquilino crea ticket', v_ticket is not null);
  perform set_config('test.ticket', v_ticket::text, true);

  insert into ticket_updates (ticket_id, author_id, body)
  values (v_ticket, pg_temp.uid('tenant'), 'Sigue goteando');
  perform pg_temp.ok('3. Inquilino responde', true);

  begin
    insert into ticket_updates (ticket_id, author_id, new_status)
    values (v_ticket, pg_temp.uid('tenant'), 'resuelto');
    perform pg_temp.ok('3. Inquilino no cambia estado por ticket_updates', false);
  exception when others then
    perform pg_temp.ok('3. Inquilino no cambia estado por ticket_updates', true);
  end;

  begin
    insert into ticket_updates (ticket_id, author_id, scheduled_for)
    values (v_ticket, pg_temp.uid('tenant'), current_date + 1);
    perform pg_temp.ok('3. Inquilino no fija fecha', false);
  exception when others then
    perform pg_temp.ok('3. Inquilino no fija fecha', true);
  end;

  begin
    update tickets set status = 'resuelto' where id = v_ticket;
    perform pg_temp.ok('3. Nadie cambia status con update directo', false);
  exception when insufficient_privilege then
    perform pg_temp.ok('3. Nadie cambia status con update directo', true);
  end;

  begin
    update tickets set assignee_id = pg_temp.uid('tenant') where id = v_ticket;
    perform pg_temp.ok('Extra. Inquilino no reasigna su ticket', false);
  exception when others then
    perform pg_temp.ok('Extra. Inquilino no reasigna su ticket', true);
  end;
end $$;
reset role;

-- =====================================================================
-- Caso 4: nadie inserta en contract_events un evento distinto de 'evento'
-- =====================================================================
select pg_temp.login('owner');
do $$
begin
  begin
    insert into contract_events (contract_id, event_type, title)
    values (pg_temp.uid('contract'), 'pago', 'Pago falso');
    perform pg_temp.ok('4. Propietario no inserta evento tipo pago', false);
  exception when others then
    perform pg_temp.ok('4. Propietario no inserta evento tipo pago', true);
  end;

  insert into contract_events (contract_id, event_type, title)
  values (pg_temp.uid('contract'), 'evento', 'Revisión anual');
  perform pg_temp.ok('4. Propietario sí inserta evento manual', true);
end $$;
reset role;

select pg_temp.login('tenant');
do $$
begin
  begin
    insert into contract_events (contract_id, event_type, title)
    values (pg_temp.uid('contract'), 'evento', 'Evento del inquilino');
    perform pg_temp.ok('4. Inquilino no inserta eventos', false);
  exception when others then
    perform pg_temp.ok('4. Inquilino no inserta eventos', true);
  end;
end $$;
reset role;

-- =====================================================================
-- Caso 6: el inquilino reporta un pago y no altera monto ni fechas
-- =====================================================================
select pg_temp.login('tenant');
do $$
declare n int;
begin
  perform report_payment(pg_temp.uid('payment'), now(), 'SINPE 12345');
  perform pg_temp.ok('6. Inquilino reporta el pago',
    (select status from payments where id = pg_temp.uid('payment')) = 'por_confirmar');

  update payments set amount = 1, due_date = '2099-01-01' where id = pg_temp.uid('payment');
  get diagnostics n = row_count;
  perform pg_temp.ok('6. Inquilino no altera monto ni fechas', n = 0);
end $$;
reset role;

-- =====================================================================
-- Caso 5: un gestor revocado o pendiente no ve nada de la propiedad
-- =====================================================================
update property_managers set status = 'revocado'
where property_id = pg_temp.uid('prop') and manager_id = pg_temp.uid('maint');

select pg_temp.login('maint');
do $$
begin
  perform pg_temp.ok('5. Revocado no ve la propiedad',
    not exists (select 1 from properties where id = pg_temp.uid('prop')));
  perform pg_temp.ok('5. Revocado no ve el contrato',
    not exists (select 1 from contracts where id = pg_temp.uid('contract')));
  perform pg_temp.ok('5. Revocado no ve tickets',
    not exists (select 1 from tickets where contract_id = pg_temp.uid('contract')));
end $$;
reset role;

-- Reinvitación: pendiente
update property_managers set status = 'pendiente'
where property_id = pg_temp.uid('prop') and manager_id = pg_temp.uid('maint');

select pg_temp.login('maint');
do $$
declare n int;
begin
  perform pg_temp.ok('5. Pendiente no ve el contrato',
    not exists (select 1 from contracts where id = pg_temp.uid('contract')));

  -- Extra: al aceptar no puede subirse de subrol
  begin
    update property_managers set status = 'activo', role_id = 'coadministrador'
    where property_id = pg_temp.uid('prop') and manager_id = pg_temp.uid('maint');
    perform pg_temp.ok('Extra. Gestor no cambia su role_id al aceptar', false);
  exception when others then
    perform pg_temp.ok('Extra. Gestor no cambia su role_id al aceptar', true);
  end;

  update property_managers set status = 'activo'
  where property_id = pg_temp.uid('prop') and manager_id = pg_temp.uid('maint');
  get diagnostics n = row_count;
  perform pg_temp.ok('Extra. Gestor acepta su invitación', n = 1);
end $$;
reset role;

-- =====================================================================
-- Plan 1: límite de propiedades gestionadas (Pro = 3; ya hay 1 marcada)
-- =====================================================================
do $$
declare v_id uuid;
begin
  for i in 1..3 loop
    insert into properties (location_id, owner_id, title, type, capacity, monthly_price)
    select location_id, owner_id, 'RLS extra ' || i, 'cuarto', 1, 50000
    from properties where id = pg_temp.uid('prop')
    returning id into v_id;
    perform set_config('test.extra' || i, v_id::text, true);
  end loop;
end $$;

select pg_temp.login('owner');
do $$
begin
  begin
    update properties set is_managed = true where id = pg_temp.uid('extra1');
    update properties set is_managed = true where id = pg_temp.uid('extra2');
    perform pg_temp.ok('Plan. Propietario marca hasta el límite del plan', true);
  exception when others then
    perform pg_temp.ok('Plan. Propietario marca hasta el límite del plan', false);
  end;

  begin
    update properties set is_managed = true where id = pg_temp.uid('extra3');
    perform pg_temp.ok('Plan. No se supera el límite del plan', false);
  exception when others then
    perform pg_temp.ok('Plan. No se supera el límite del plan', true);
  end;
end $$;
reset role;

-- =====================================================================
-- Plan 2: dentro de los 7 días de gracia todavía se escribe
-- =====================================================================
update subscriptions set end_date = now() - interval '3 days' where id = pg_temp.uid('sub');
update payments set status = 'pendiente', paid_at = null where id = pg_temp.uid('payment');

select pg_temp.login('tenant');
do $$
begin
  insert into tickets (contract_id, title, category, reporter_id)
  values (pg_temp.uid('contract'), 'Ticket en gracia', 'otro', pg_temp.uid('tenant'));
  perform pg_temp.ok('Plan. En período de gracia el inquilino crea tickets', true);
exception when others then
  perform pg_temp.ok('Plan. En período de gracia el inquilino crea tickets', false);
end $$;
reset role;

-- =====================================================================
-- Plan 3: suscripción vencida (fuera de la gracia): solo lectura para todos
-- =====================================================================
update subscriptions set end_date = now() - interval '8 days' where id = pg_temp.uid('sub');

select pg_temp.login('tenant');
do $$
begin
  begin
    insert into tickets (contract_id, title, category, reporter_id)
    values (pg_temp.uid('contract'), 'Ticket vencido', 'otro', pg_temp.uid('tenant'));
    perform pg_temp.ok('Plan. Vencido: inquilino no crea tickets', false);
  exception when others then
    perform pg_temp.ok('Plan. Vencido: inquilino no crea tickets', true);
  end;

  begin
    perform report_payment(pg_temp.uid('payment'), now(), null);
    perform pg_temp.ok('Plan. Vencido: inquilino no reporta pagos', false);
  exception when others then
    perform pg_temp.ok('Plan. Vencido: inquilino no reporta pagos', true);
  end;

  perform pg_temp.ok('Plan. Vencido: inquilino sigue viendo contrato y pagos',
    exists (select 1 from contracts where id = pg_temp.uid('contract'))
    and exists (select 1 from payments where id = pg_temp.uid('payment')));
end $$;
reset role;

select pg_temp.login('coadmin');
do $$
begin
  begin
    update contracts set payment_day = 12 where id = pg_temp.uid('contract');
    perform pg_temp.ok('Plan. Vencido: coadministrador no edita el contrato', false);
  exception when others then
    perform pg_temp.ok('Plan. Vencido: coadministrador no edita el contrato', true);
  end;
end $$;
reset role;

select pg_temp.login('owner');
do $$
begin
  perform pg_temp.ok('Plan. Vencido: propietario sigue viendo el contrato',
    exists (select 1 from contracts where id = pg_temp.uid('contract')));
  perform pg_temp.ok('Plan. Vencido: la propiedad sigue marcada como gestionada',
    (select is_managed from properties where id = pg_temp.uid('prop')));
end $$;
reset role;

-- =====================================================================
-- Plan 4: suscripción renovada pero propiedad desmarcada: tampoco se escribe
-- =====================================================================
update subscriptions set end_date = now() + interval '30 days' where id = pg_temp.uid('sub');

select pg_temp.login('owner');
update properties set is_managed = false where id = pg_temp.uid('prop');
reset role;

select pg_temp.login('tenant');
do $$
begin
  begin
    insert into tickets (contract_id, title, category, reporter_id)
    values (pg_temp.uid('contract'), 'Ticket desmarcada', 'otro', pg_temp.uid('tenant'));
    perform pg_temp.ok('Plan. Desmarcada: inquilino no crea tickets', false);
  exception when others then
    perform pg_temp.ok('Plan. Desmarcada: inquilino no crea tickets', true);
  end;
end $$;
reset role;

-- =====================================================================
-- Bitácora con códigos: los triggers guardan código y no frase
-- =====================================================================
do $$
begin
  perform pg_temp.ok('Bitácora. Contrato creado y editado con código',
    exists (select 1 from contract_events where contract_id = pg_temp.uid('contract') and event_code = 'contract.created' and title is null)
    and exists (select 1 from contract_events where contract_id = pg_temp.uid('contract') and event_code = 'contract.edited'));
  perform pg_temp.ok('Bitácora. Ticket creado y respuesta con código',
    exists (select 1 from contract_events where contract_id = pg_temp.uid('contract') and event_code = 'ticket.created')
    and exists (select 1 from contract_events where contract_id = pg_temp.uid('contract') and event_code = 'ticket.updated'));
  perform pg_temp.ok('Bitácora. Aviso de pago con código y mes',
    exists (select 1 from contract_events where contract_id = pg_temp.uid('contract')
            and event_code = 'payment.reported' and event_data ? 'month'));
end $$;

select pg_temp.login('owner');
do $$
begin
  begin
    insert into contract_events (contract_id, event_type, title, event_code)
    values (pg_temp.uid('contract'), 'evento', 'Falso', 'payment.paid');
    perform pg_temp.ok('Bitácora. Un evento manual no puede llevar código', false);
  exception when others then
    perform pg_temp.ok('Bitácora. Un evento manual no puede llevar código', true);
  end;
end $$;
reset role;

-- =====================================================================
-- Extra: catálogo público sin sesión
-- =====================================================================
select set_config('request.jwt.claims', '{"role":"anon"}', true),
       set_config('role', 'anon', true);
do $$
begin
  perform pg_temp.ok('Extra. Anon ve la propiedad publicada',
    exists (select 1 from properties where id = pg_temp.uid('pub')));
  perform pg_temp.ok('Extra. Anon no ve la propiedad ocupada',
    not exists (select 1 from properties where id = pg_temp.uid('prop')));
  perform pg_temp.ok('Extra. Anon ve el perfil del dueño',
    exists (select 1 from users where id = pg_temp.uid('owner')));
  perform pg_temp.ok('Extra. Anon no ve al inquilino',
    not exists (select 1 from users where id = pg_temp.uid('tenant')));
  perform pg_temp.ok('Extra. Anon encuentra la publicada en search_properties',
    exists (select 1 from search_properties() where id = pg_temp.uid('pub')));
  perform pg_temp.ok('Extra. Anon no encuentra la ocupada en search_properties',
    not exists (select 1 from search_properties() where id = pg_temp.uid('prop')));
end $$;
reset role;

-- La búsqueda es solo del catálogo: el dueño tampoco ve ahí su propiedad no publicada
select pg_temp.login('owner');
do $$
begin
  perform pg_temp.ok('Extra. search_properties omite la no publicada del propio dueño',
    not exists (select 1 from search_properties() where id = pg_temp.uid('prop')));
end $$;
reset role;

-- Reporte final. Sale como error a propósito: así el editor lo muestra
-- y la transacción se descarta, sin dejar datos de prueba.
do $$
begin
  raise exception E'Resultados RLS (datos descartados):\n%',
    (select string_agg(line, E'\n' order by ts) from test_results);
end $$;
