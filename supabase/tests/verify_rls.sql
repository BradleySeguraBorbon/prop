-- =====================================================================
-- Verificación de RLS de Prop
-- Ejecutar COMPLETO en el SQL Editor de Supabase (rol postgres).
-- Todo corre en una transacción que se descarta al final: no deja datos.
-- Los resultados (PASS / FAIL) salen en el mensaje de error final "Resultados RLS".
-- Si sale cualquier otro error, el script se detuvo antes; ese error indica dónde.
--
-- Requisito: haber ejecutado antes supabase/scripts/seed_test_data.sql
-- (crea las 5 cuentas de prueba que usa este script).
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
      ('coadmin', 'coadmin@prop.test'),
      ('seeker',  'buscador@prop.test')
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

  -- El contrato ya generó sus cuotas: se toma (o crea) la del mes con un vencimiento conocido
  insert into payments (contract_id, billing_month, amount, due_date)
  values (v_contract, date_trunc('month', current_date), 200000, current_date + 5)
  on conflict (contract_id, billing_month) do update set due_date = excluded.due_date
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

  -- Cambiar el día de pago regenera las cuotas futuras pendientes: la de prueba pasa a ser
  -- la cuota pendiente más próxima del contrato
  perform set_config('test.payment', (
    select id::text from payments
    where contract_id = pg_temp.uid('contract') and status = 'pendiente'
    order by due_date limit 1
  ), true);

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
declare v_ticket uuid; v_first int; v_second int;
begin
  insert into tickets (contract_id, title, category, reporter_id)
  values (pg_temp.uid('contract'), 'Fuga en el baño', 'mantenimiento', pg_temp.uid('tenant'))
  returning id, number into v_ticket, v_first;
  perform pg_temp.ok('3. Inquilino crea ticket', v_ticket is not null);
  perform set_config('test.ticket', v_ticket::text, true);

  insert into tickets (contract_id, title, category, reporter_id)
  values (pg_temp.uid('contract'), 'Ruido', 'convivencia', pg_temp.uid('tenant'))
  returning number into v_second;
  perform pg_temp.ok('3. Tickets numerados en orden dentro del contrato', v_second = v_first + 1);

  begin
    insert into tickets (contract_id, title, category, reporter_id, number)
    values (pg_temp.uid('contract'), 'Número propio', 'otro', pg_temp.uid('tenant'), 999);
    perform pg_temp.ok('3. Nadie fija el número al crear', false);
  exception when insufficient_privilege then
    perform pg_temp.ok('3. Nadie fija el número al crear', true);
  end;

  begin
    update tickets set number = 999 where id = v_ticket;
    perform pg_temp.ok('3. Nadie cambia el número', false);
  exception when insufficient_privilege then
    perform pg_temp.ok('3. Nadie cambia el número', true);
  end;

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

  begin
    insert into tickets (contract_id, title, category, reporter_id)
    values (pg_temp.uid('contract'), repeat('x', 61), 'otro', pg_temp.uid('tenant'));
    perform pg_temp.ok('3. Título de más de 60 caracteres falla', false);
  exception when check_violation then
    perform pg_temp.ok('3. Título de más de 60 caracteres falla', true);
  end;

  perform pg_temp.ok('3. Inquilino no recibe posibles responsables',
    not exists (select 1 from ticket_assignees(pg_temp.uid('contract'))));
end $$;
reset role;

-- Posibles responsables: el dueño ve a los dos gestores activos con 'tickets'
select pg_temp.login('owner');
do $$
begin
  perform pg_temp.ok('3. Dueño ve a los gestores en ticket_assignees',
    (select count(*) from ticket_assignees(pg_temp.uid('contract'))
     where id in (pg_temp.uid('maint'), pg_temp.uid('coadmin'))) = 2);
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

-- =====================================================================
-- Solicitudes de contrato: el contrato solo nace cuando el inquilino acepta
-- =====================================================================
do $$
declare v_free uuid;
begin
  -- Propiedad sin publicar ni contrato, incluida en el plan
  insert into properties (location_id, owner_id, title, type, capacity, monthly_price, status)
  select location_id, owner_id, 'RLS libre', 'apartamento', 2, 150000, 'inactiva'
  from properties where id = pg_temp.uid('prop')
  returning id into v_free;

  update properties set is_managed = true where id = v_free;
  perform set_config('test.free', v_free::text, true);

  -- El buscador debe empezar sin contrato ni solicitudes, aunque las pruebas en el
  -- dispositivo le hayan dejado alguno (se descarta con la transacción)
  update contracts set status = 'finalizado' where tenant_id = pg_temp.uid('seeker') and status = 'activo';
  update contract_requests set status = 'cancelada' where tenant_id = pg_temp.uid('seeker') and status = 'pendiente';
end $$;

-- Intenta una solicitud sobre la propiedad libre y valida el código del error
create function pg_temp.request_fails(p_name text, p_tenant text, p_code text) returns void
language plpgsql as $$
begin
  insert into contract_requests (property_id, tenant_id, start_date, monthly_amount, payment_day)
  values (pg_temp.uid('free'), pg_temp.uid(p_tenant), current_date, 150000, 5);
  perform pg_temp.ok(p_name, false);
exception when others then
  perform pg_temp.ok(p_name, sqlerrm = p_code);
end;
$$;

select pg_temp.login('tenant');
do $$
begin
  begin
    insert into contract_requests (property_id, tenant_id, start_date, monthly_amount, payment_day)
    values (pg_temp.uid('free'), pg_temp.uid('tenant'), current_date, 150000, 5);
    perform pg_temp.ok('Solicitud. El inquilino no crea solicitudes', false);
  exception when others then
    perform pg_temp.ok('Solicitud. El inquilino no crea solicitudes', true);
  end;
end $$;
reset role;

select pg_temp.login('owner');
do $$
declare v_request uuid;
begin
  perform pg_temp.request_fails('Solicitud. Solo a cuentas de inquilino', 'coadmin', 'CONTRACT_TENANT_NOT_INQUILINO');
  perform pg_temp.request_fails('Solicitud. No a un inquilino con contrato activo', 'tenant', 'TENANT_HAS_ACTIVE_CONTRACT');

  insert into contract_requests (property_id, tenant_id, start_date, monthly_amount, payment_day)
  values (pg_temp.uid('free'), pg_temp.uid('seeker'), current_date, 150000, 5)
  returning id into v_request;
  perform set_config('test.request', v_request::text, true);
  perform pg_temp.ok('Solicitud. El propietario la envía pendiente', true);

  perform pg_temp.request_fails('Solicitud. Una sola pendiente por propiedad', 'seeker', 'CONTRACT_REQUEST_PENDING');
  perform pg_temp.ok('Solicitud. El propietario ve al inquilino invitado',
    exists (select 1 from users where id = pg_temp.uid('seeker')));
end $$;
reset role;

select pg_temp.login('maint');
do $$
begin
  perform pg_temp.ok('Solicitud. Mantenimiento no ve solicitudes',
    not exists (select 1 from contract_requests where id = pg_temp.uid('request')));
end $$;
reset role;

select pg_temp.login('tenant');
do $$
begin
  perform pg_temp.ok('Solicitud. Otro inquilino no la ve',
    not exists (select 1 from contract_requests where id = pg_temp.uid('request')));
  begin
    perform respond_contract_request(pg_temp.uid('request'), true);
    perform pg_temp.ok('Solicitud. Otro inquilino no la responde', false);
  exception when others then
    perform pg_temp.ok('Solicitud. Otro inquilino no la responde', sqlerrm = 'CONTRACT_REQUEST_NOT_PENDING');
  end;
end $$;
reset role;

-- Sin plan no se acepta
update properties set is_managed = false where id = pg_temp.uid('free');

select pg_temp.login('seeker');
do $$
begin
  perform pg_temp.ok('Solicitud. El invitado la ve',
    exists (select 1 from contract_requests where id = pg_temp.uid('request')));
  perform pg_temp.ok('Solicitud. El invitado ve la propiedad sin publicar',
    exists (select 1 from properties where id = pg_temp.uid('free')));
  perform pg_temp.ok('Solicitud. El invitado ve al dueño',
    exists (select 1 from users where id = pg_temp.uid('owner')));
  begin
    perform respond_contract_request(pg_temp.uid('request'), true);
    perform pg_temp.ok('Solicitud. Sin plan no se acepta', false);
  exception when others then
    perform pg_temp.ok('Solicitud. Sin plan no se acepta', sqlerrm = 'PLAN_REQUIRED');
  end;
end $$;
reset role;

update properties set is_managed = true where id = pg_temp.uid('free');

select pg_temp.login('seeker');
do $$
declare v_contract uuid;
begin
  v_contract := respond_contract_request(pg_temp.uid('request'), true);
  perform set_config('test.free_contract', v_contract::text, true);
  perform pg_temp.ok('Solicitud. Aceptar crea el contrato activo',
    exists (select 1 from contracts where id = v_contract and status = 'activo' and tenant_id = pg_temp.uid('seeker')));
  perform pg_temp.ok('Solicitud. Queda aceptada y enlazada',
    exists (select 1 from contract_requests where id = pg_temp.uid('request') and status = 'aceptada' and contract_id = v_contract));
end $$;
reset role;

do $$
begin
  perform pg_temp.ok('Solicitud. La propiedad pasa a ocupada',
    (select status from properties where id = pg_temp.uid('free')) = 'ocupada');
  perform pg_temp.ok('Solicitud. La bitácora registra contract.created',
    exists (select 1 from contract_events where contract_id = pg_temp.uid('free_contract')
            and event_code = 'contract.created' and actor_id = pg_temp.uid('seeker')));
end $$;

select pg_temp.login('owner');
do $$
begin
  perform pg_temp.request_fails('Solicitud. No en una propiedad con contrato activo', 'seeker', 'PROPERTY_HAS_ACTIVE_CONTRACT');
  update contracts set status = 'finalizado' where id = pg_temp.uid('free_contract');
end $$;
reset role;

do $$
begin
  perform pg_temp.ok('Solicitud. Al finalizar, la propiedad pasa a pausada',
    (select status from properties where id = pg_temp.uid('free')) = 'pausada');
end $$;

-- Cancelación: el dueño retira una pendiente y el inquilino ya no puede responderla
select pg_temp.login('owner');
do $$
declare v_request uuid;
begin
  insert into contract_requests (property_id, tenant_id, start_date, monthly_amount, payment_day)
  values (pg_temp.uid('free'), pg_temp.uid('seeker'), current_date, 150000, 5)
  returning id into v_request;
  perform set_config('test.request2', v_request::text, true);

  perform cancel_contract_request(v_request);
  perform pg_temp.ok('Solicitud. El propietario la cancela',
    (select status from contract_requests where id = v_request) = 'cancelada');
end $$;
reset role;

select pg_temp.login('seeker');
do $$
begin
  begin
    perform respond_contract_request(pg_temp.uid('request2'), true);
    perform pg_temp.ok('Solicitud. Cancelada no se acepta', false);
  exception when others then
    perform pg_temp.ok('Solicitud. Cancelada no se acepta', sqlerrm = 'CONTRACT_REQUEST_NOT_PENDING');
  end;
end $$;
reset role;

-- =====================================================================
-- Gestión de contrato: reactivación por solicitud y eventos con fecha.
-- Parte del contrato de 'RLS libre' que quedó finalizado arriba.
-- =====================================================================
select pg_temp.login('owner');
do $$
declare v_request uuid;
begin
  begin
    update contracts set status = 'activo' where id = pg_temp.uid('free_contract');
    perform pg_temp.ok('Gestión. Un contrato terminado no se reactiva por update', false);
  exception when others then
    perform pg_temp.ok('Gestión. Un contrato terminado no se reactiva por update',
      sqlerrm = 'CONTRACT_REACTIVATION_REQUIRES_REQUEST');
  end;

  begin
    insert into contract_requests (property_id, tenant_id, contract_id, start_date, monthly_amount, payment_day)
    values (pg_temp.uid('free'), pg_temp.uid('tenant'), pg_temp.uid('free_contract'), current_date, 160000, 10);
    perform pg_temp.ok('Gestión. La reactivación exige el mismo inquilino', false);
  exception when others then
    perform pg_temp.ok('Gestión. La reactivación exige el mismo inquilino', sqlerrm = 'CONTRACT_NOT_ENDED');
  end;

  insert into contract_requests (property_id, tenant_id, contract_id, start_date, monthly_amount, payment_day)
  values (pg_temp.uid('free'), pg_temp.uid('seeker'), pg_temp.uid('free_contract'), current_date, 160000, 10)
  returning id into v_request;
  perform set_config('test.reactivation', v_request::text, true);
end $$;
reset role;

select pg_temp.login('seeker');
do $$
declare v_contract uuid;
begin
  v_contract := respond_contract_request(pg_temp.uid('reactivation'), true);
  perform pg_temp.ok('Gestión. Aceptar reactiva el mismo contrato', v_contract = pg_temp.uid('free_contract'));
end $$;
reset role;

do $$
begin
  perform pg_temp.ok('Gestión. El contrato reactivado queda activo con los términos nuevos',
    exists (select 1 from contracts where id = pg_temp.uid('free_contract') and status = 'activo' and monthly_amount = 160000));
  perform pg_temp.ok('Gestión. Reactivar no crea otro contrato',
    (select count(*) from contracts where property_id = pg_temp.uid('free')) = 1);
  perform pg_temp.ok('Gestión. Al reactivar, la propiedad vuelve a ocupada',
    (select status from properties where id = pg_temp.uid('free')) = 'ocupada');
end $$;

-- Eventos manuales con fecha propia: solo quien tiene 'contrato'
select pg_temp.login('owner');
do $$
begin
  insert into contract_events (contract_id, event_type, title, actor_id, occurred_on)
  values (pg_temp.uid('free_contract'), 'evento', 'Inspección', pg_temp.uid('owner'), current_date + 10);
  perform pg_temp.ok('Gestión. El propietario agrega un evento con fecha futura',
    exists (select 1 from contract_events where contract_id = pg_temp.uid('free_contract')
            and title = 'Inspección' and occurred_on = current_date + 10));
end $$;
reset role;

select pg_temp.login('seeker');
do $$
begin
  begin
    insert into contract_events (contract_id, event_type, title, actor_id)
    values (pg_temp.uid('free_contract'), 'evento', 'Falso', pg_temp.uid('seeker'));
    perform pg_temp.ok('Gestión. El inquilino no agrega eventos', false);
  exception when others then
    perform pg_temp.ok('Gestión. El inquilino no agrega eventos', true);
  end;
end $$;
reset role;

-- No se reactiva si la propiedad ya tiene otro contrato activo
select pg_temp.login('owner');
update contracts set status = 'finalizado' where id = pg_temp.uid('free_contract');
reset role;

insert into contracts (property_id, tenant_id, start_date, monthly_amount, payment_day)
values (pg_temp.uid('free'), pg_temp.uid('tenant'), current_date, 150000, 5);

select pg_temp.login('owner');
do $$
begin
  begin
    insert into contract_requests (property_id, tenant_id, contract_id, start_date, monthly_amount, payment_day)
    values (pg_temp.uid('free'), pg_temp.uid('seeker'), pg_temp.uid('free_contract'), current_date, 160000, 10);
    perform pg_temp.ok('Gestión. No se reactiva con otro contrato activo en la propiedad', false);
  exception when others then
    perform pg_temp.ok('Gestión. No se reactiva con otro contrato activo en la propiedad',
      sqlerrm = 'PROPERTY_HAS_ACTIVE_CONTRACT');
  end;
end $$;
reset role;

-- =====================================================================
-- Cuotas: se generan con el contrato y siguen su ciclo
-- =====================================================================
do $$
declare v_pay uuid; v_contract uuid; v_past uuid;
begin
  insert into properties (location_id, owner_id, title, type, capacity, monthly_price, status)
  select location_id, owner_id, 'RLS pagos', 'casa', 2, 100000, 'publicada'
  from properties where id = pg_temp.uid('prop')
  returning id into v_pay;
  -- Los casos anteriores ya usaron las unidades del plan Pro: se liberan para esta propiedad
  update properties set is_managed = false where owner_id = pg_temp.uid('owner') and id <> v_pay;
  update properties set is_managed = true where id = v_pay;

  insert into property_managers (property_id, manager_id, role_id, status) values
    (v_pay, pg_temp.uid('maint'),   'mantenimiento',   'activo'),
    (v_pay, pg_temp.uid('coadmin'), 'coadministrador', 'activo');

  -- Empezó hace tres meses y no tiene fin
  insert into contracts (property_id, tenant_id, start_date, monthly_amount, payment_day)
  values (v_pay, pg_temp.uid('tenant'), (date_trunc('month', current_date) - interval '3 months')::date, 100000, 1)
  returning id into v_contract;

  perform pg_temp.ok('Cuotas. Se generan al crear el contrato, con 12 meses por delante',
    (select count(*) from payments where contract_id = v_contract) >= 15
    and exists (select 1 from payments where contract_id = v_contract and due_date > current_date + interval '11 months'));

  -- Una cuota pasada ya pagada, para ver que no se toca
  select id into v_past from payments where contract_id = v_contract order by due_date limit 1;
  update payments set status = 'pagado', paid_at = now() where id = v_past;

  perform set_config('test.pay_contract', v_contract::text, true);
  perform set_config('test.pay_past', v_past::text, true);
end $$;

select pg_temp.login('maint');
do $$
begin
  perform pg_temp.ok('Cuotas. Mantenimiento no ve los pagos',
    not exists (select 1 from payments where contract_id = pg_temp.uid('pay_contract')));
  perform pg_temp.ok('Cuotas. Mantenimiento no ve eventos de pago en la bitácora',
    not exists (select 1 from contract_events where contract_id = pg_temp.uid('pay_contract') and event_type = 'pago'));
  perform pg_temp.ok('Cuotas. Mantenimiento sí ve el resto de la bitácora',
    exists (select 1 from contract_events where contract_id = pg_temp.uid('pay_contract') and event_type = 'contrato'));
end $$;
reset role;

select pg_temp.login('coadmin');
do $$
declare n int;
begin
  perform pg_temp.ok('Cuotas. Coadministrador ve los pagos',
    exists (select 1 from payments where contract_id = pg_temp.uid('pay_contract')));

  select count(*) into n from payments where contract_id = pg_temp.uid('pay_contract');
  perform ensure_contract_payments(pg_temp.uid('pay_contract'));
  perform pg_temp.ok('Cuotas. Completar 12 meses no duplica',
    (select count(*) from payments where contract_id = pg_temp.uid('pay_contract')) = n);
end $$;
reset role;

select pg_temp.login('tenant');
do $$
begin
  perform pg_temp.ok('Cuotas. El inquilino ve sus pagos',
    exists (select 1 from payments where contract_id = pg_temp.uid('pay_contract')));
end $$;
reset role;

-- Editar el monto: las futuras pendientes cambian; la pagada no
select pg_temp.login('owner');
update contracts set monthly_amount = 120000 where id = pg_temp.uid('pay_contract');
reset role;

do $$
begin
  perform pg_temp.ok('Cuotas. Editar términos actualiza las futuras pendientes',
    not exists (select 1 from payments where contract_id = pg_temp.uid('pay_contract')
                and status = 'pendiente' and due_date >= current_date and amount <> 120000));
  perform pg_temp.ok('Cuotas. Editar términos no toca las pagadas',
    (select amount from payments where id = pg_temp.uid('pay_past')) = 100000);
end $$;

-- Finalizar: se borran las futuras pendientes; las anteriores quedan
select pg_temp.login('owner');
update contracts set status = 'finalizado' where id = pg_temp.uid('pay_contract');
reset role;

do $$
begin
  perform pg_temp.ok('Cuotas. Al finalizar no quedan cuotas futuras pendientes',
    not exists (select 1 from payments where contract_id = pg_temp.uid('pay_contract')
                and status = 'pendiente' and due_date > current_date));
  perform pg_temp.ok('Cuotas. Al finalizar se conservan las anteriores',
    exists (select 1 from payments where id = pg_temp.uid('pay_past') and status = 'pagado'));
  perform pg_temp.ok('Fin. Al finalizar se fijan la fecha de fin y el plazo de reseñas',
    exists (select 1 from contracts where id = pg_temp.uid('pay_contract')
            and ended_at = now() and review_deadline = now() + interval '14 days'));
end $$;

-- Reactivar (como lo hace respond_contract_request): se generan desde hoy
do $$
begin
  perform set_config('prop.contract_reactivation', 'on', true);
  update contracts set status = 'activo' where id = pg_temp.uid('pay_contract');
  perform set_config('prop.contract_reactivation', 'off', true);
  perform pg_temp.ok('Cuotas. Al reactivar vuelven las cuotas futuras',
    exists (select 1 from payments where contract_id = pg_temp.uid('pay_contract')
            and status = 'pendiente' and due_date > current_date));
  perform pg_temp.ok('Fin. Al reactivar se borran la fecha de fin y el plazo',
    exists (select 1 from contracts where id = pg_temp.uid('pay_contract')
            and ended_at is null and review_deadline is null));
end $$;

-- El cliente no fija la fecha de fin: la base la conserva
select pg_temp.login('owner');
update contracts set ended_at = now() - interval '1 year' where id = pg_temp.uid('pay_contract');
reset role;

do $$
begin
  perform pg_temp.ok('Fin. El dueño no fija la fecha de fin a mano',
    (select ended_at from contracts where id = pg_temp.uid('pay_contract')) is null);
end $$;

-- =====================================================================
-- Reseñas: ocultas hasta que ambas partes envían la suya o vence el plazo
-- =====================================================================
do $$
declare v_prop uuid; v_contract uuid; v_late uuid;
begin
  insert into properties (location_id, owner_id, title, type, capacity, monthly_price, status)
  select location_id, owner_id, 'RLS reseñas', 'casa', 2, 150000, 'pausada'
  from properties where id = pg_temp.uid('prop')
  returning id into v_prop;

  insert into property_managers (property_id, manager_id, role_id, status)
  values (v_prop, pg_temp.uid('coadmin'), 'coadministrador', 'activo');

  -- Uno con el inquilino y otro con el buscador, ambos ya finalizados
  insert into contracts (property_id, tenant_id, start_date, monthly_amount, payment_day, status)
  values (v_prop, pg_temp.uid('tenant'), current_date - 60, 150000, 5, 'finalizado')
  returning id into v_contract;

  insert into contracts (property_id, tenant_id, start_date, monthly_amount, payment_day, status)
  values (v_prop, pg_temp.uid('seeker'), current_date - 90, 150000, 5, 'finalizado')
  returning id into v_late;

  -- El dueño ya reseñó al buscador
  insert into reviews (contract_id, author_id, recipient_id, rating, comment)
  values (v_late, pg_temp.uid('owner'), pg_temp.uid('seeker'), 3, 'Regular');

  perform set_config('test.rev_contract', v_contract::text, true);
  perform set_config('test.rev_late', v_late::text, true);
end $$;

select pg_temp.login('tenant');
do $$
begin
  insert into reviews (contract_id, author_id, recipient_id, rating, comment)
  values (pg_temp.uid('rev_contract'), pg_temp.uid('tenant'), pg_temp.uid('owner'), 4, 'Buen dueño');
  perform pg_temp.ok('Reseñas. El inquilino reseña al dueño', true);

  perform pg_temp.ok('Reseñas. El autor ve la suya',
    exists (select 1 from reviews where contract_id = pg_temp.uid('rev_contract') and author_id = pg_temp.uid('tenant')));

  begin
    insert into reviews (contract_id, author_id, recipient_id, rating)
    values (pg_temp.uid('contract'), pg_temp.uid('tenant'), pg_temp.uid('owner'), 5);
    perform pg_temp.ok('Reseñas. No se reseña un contrato activo', false);
  exception when others then
    perform pg_temp.ok('Reseñas. No se reseña un contrato activo', sqlerrm = 'CONTRACT_NOT_ENDED');
  end;
end $$;
reset role;

select pg_temp.login('owner');
do $$
begin
  perform pg_temp.ok('Reseñas. El destinatario no la ve antes de enviar la suya',
    not exists (select 1 from reviews where contract_id = pg_temp.uid('rev_contract')));
  perform pg_temp.ok('Reseñas. El destinatario sabe que la otra parte ya envió la suya',
    has_counterpart_reviewed(pg_temp.uid('rev_contract')));

  begin
    insert into reviews (contract_id, author_id, recipient_id, rating, comment)
    values (pg_temp.uid('rev_contract'), pg_temp.uid('owner'), pg_temp.uid('tenant'), 5, repeat('x', 281));
    perform pg_temp.ok('Reseñas. El comentario no pasa de 280 caracteres', false);
  exception when check_violation then
    perform pg_temp.ok('Reseñas. El comentario no pasa de 280 caracteres', true);
  end;

  begin
    insert into reviews (contract_id, author_id, recipient_id, rating)
    values (pg_temp.uid('rev_contract'), pg_temp.uid('owner'), pg_temp.uid('coadmin'), 5);
    perform pg_temp.ok('Reseñas. Solo se reseña a la otra parte', false);
  exception when others then
    perform pg_temp.ok('Reseñas. Solo se reseña a la otra parte', true);
  end;

  insert into reviews (contract_id, author_id, recipient_id, rating, comment)
  values (pg_temp.uid('rev_contract'), pg_temp.uid('owner'), pg_temp.uid('tenant'), 5, 'Buen inquilino');

  perform pg_temp.ok('Reseñas. Con ambas enviadas, el dueño ve la del inquilino',
    exists (select 1 from reviews where contract_id = pg_temp.uid('rev_contract') and author_id = pg_temp.uid('tenant')));

  update reviews set rating = 1 where contract_id = pg_temp.uid('rev_contract');
  perform pg_temp.ok('Reseñas. Nadie edita una reseña',
    not exists (select 1 from reviews where contract_id = pg_temp.uid('rev_contract') and rating = 1));
end $$;
reset role;

select pg_temp.login('tenant');
do $$
begin
  perform pg_temp.ok('Reseñas. Con ambas enviadas, el inquilino ve la del dueño',
    exists (select 1 from reviews where contract_id = pg_temp.uid('rev_contract') and author_id = pg_temp.uid('owner')));
end $$;
reset role;

select pg_temp.login('coadmin');
do $$
begin
  perform pg_temp.ok('Reseñas. El gestor no ve las reseñas',
    not exists (select 1 from reviews where contract_id = pg_temp.uid('rev_contract')));
  perform pg_temp.ok('Reseñas. El gestor no sabe si alguien reseñó',
    not has_counterpart_reviewed(pg_temp.uid('rev_contract')));

  begin
    insert into reviews (contract_id, author_id, recipient_id, rating)
    values (pg_temp.uid('rev_contract'), pg_temp.uid('coadmin'), pg_temp.uid('tenant'), 3);
    perform pg_temp.ok('Reseñas. El gestor no reseña', false);
  exception when others then
    perform pg_temp.ok('Reseñas. El gestor no reseña', sqlerrm <> 'CONTRACT_NOT_ENDED');
  end;
end $$;
reset role;

select pg_temp.login('seeker');
do $$
begin
  perform pg_temp.ok('Reseñas. Otro inquilino ve una reseña revelada sobre el dueño',
    exists (select 1 from reviews where contract_id = pg_temp.uid('rev_contract') and author_id = pg_temp.uid('tenant')));
  perform pg_temp.ok('Reseñas. Oculta para el destinatario antes del plazo',
    not exists (select 1 from reviews where contract_id = pg_temp.uid('rev_late')));
end $$;
reset role;

-- Vence el plazo del contrato del buscador. El trigger pisa estas columnas,
-- así que se apaga solo para mover la fecha (la transacción se descarta).
alter table contracts disable trigger contracts_set_ended_at;
update contracts
set ended_at = now() - interval '20 days', review_deadline = now() - interval '6 days'
where id = pg_temp.uid('rev_late');
alter table contracts enable trigger contracts_set_ended_at;

select pg_temp.login('seeker');
do $$
begin
  perform pg_temp.ok('Reseñas. Al vencer el plazo se revela aunque falte una',
    exists (select 1 from reviews where contract_id = pg_temp.uid('rev_late')));

  begin
    insert into reviews (contract_id, author_id, recipient_id, rating)
    values (pg_temp.uid('rev_late'), pg_temp.uid('seeker'), pg_temp.uid('owner'), 2);
    perform pg_temp.ok('Reseñas. No se reseña después del plazo', false);
  exception when others then
    perform pg_temp.ok('Reseñas. No se reseña después del plazo', sqlerrm = 'REVIEW_WINDOW_CLOSED');
  end;
end $$;
reset role;

-- =====================================================================
-- Notificaciones: las crean los triggers, cada uno ve solo las suyas
-- =====================================================================
do $$
declare v_pay uuid;
begin
  -- Propiedad de 'RLS pagos' (gestionada, con plan): mantenimiento se invita de nuevo
  select property_id into v_pay from contracts where id = pg_temp.uid('pay_contract');
  delete from property_managers where property_id = v_pay and manager_id = pg_temp.uid('maint');
  perform set_config('test.pay_prop', v_pay::text, true);
end $$;

select pg_temp.login('owner');
insert into property_managers (property_id, manager_id, role_id)
values (pg_temp.uid('pay_prop'), pg_temp.uid('maint'), 'mantenimiento');
reset role;

do $$
begin
  perform pg_temp.ok('Notificaciones. La invitación avisa al gestor',
    exists (select 1 from notifications where user_id = pg_temp.uid('maint') and code = 'manager.invited'
            and data ->> 'property_title' = 'RLS pagos'));
  perform pg_temp.ok('Notificaciones. Quien invita no se avisa a sí mismo',
    not exists (select 1 from notifications where user_id = pg_temp.uid('owner') and code = 'manager.invited'));
end $$;

select pg_temp.login('maint');
do $$
declare n int;
begin
  perform pg_temp.ok('Notificaciones. El gestor ve la suya',
    exists (select 1 from notifications where code = 'manager.invited'));

  update notifications set is_read = true where code = 'manager.invited';
  get diagnostics n = row_count;
  perform pg_temp.ok('Notificaciones. Se marca como leída', n > 0);

  begin
    update notifications set code = 'otro' where code = 'manager.invited';
    perform pg_temp.ok('Notificaciones. Solo se edita is_read', false);
  exception when insufficient_privilege then
    perform pg_temp.ok('Notificaciones. Solo se edita is_read', true);
  end;

  update property_managers set status = 'activo'
  where property_id = pg_temp.uid('pay_prop') and manager_id = pg_temp.uid('maint');
end $$;
reset role;

do $$
begin
  perform pg_temp.ok('Notificaciones. Aceptar la invitación avisa al dueño',
    exists (select 1 from notifications where user_id = pg_temp.uid('owner') and code = 'manager.accepted'));
end $$;

select pg_temp.login('owner');
do $$
begin
  perform pg_temp.ok('Notificaciones. Nadie ve las de otros',
    not exists (select 1 from notifications where user_id <> pg_temp.uid('owner')));
end $$;
reset role;

-- Un ticket nuevo avisa al dueño y a los gestores con tickets, no a quien lo crea
select pg_temp.login('tenant');
insert into tickets (contract_id, title, category, reporter_id)
values (pg_temp.uid('pay_contract'), 'Notificación', 'otro', pg_temp.uid('tenant'));
reset role;

do $$
begin
  perform pg_temp.ok('Notificaciones. Un ticket nuevo avisa al dueño',
    exists (select 1 from notifications where user_id = pg_temp.uid('owner') and code = 'ticket.created'
            and data ->> 'ticket_title' = 'Notificación'));
  perform pg_temp.ok('Notificaciones. Un ticket nuevo avisa al gestor de mantenimiento',
    exists (select 1 from notifications where user_id = pg_temp.uid('maint') and code = 'ticket.created'));
  perform pg_temp.ok('Notificaciones. Quien crea el ticket no se avisa',
    not exists (select 1 from notifications where user_id = pg_temp.uid('tenant') and code = 'ticket.created'
                and data ->> 'ticket_title' = 'Notificación'));
end $$;

-- Vencidas: con más de 7 días ya no se ven, aunque el borrado diario no haya pasado
update notifications set created_at = now() - interval '8 days'
where user_id = pg_temp.uid('maint') and code = 'manager.invited';

select pg_temp.login('maint');
do $$
begin
  perform pg_temp.ok('Notificaciones. Las de más de 7 días no se ven',
    not exists (select 1 from notifications where code = 'manager.invited'));
end $$;
reset role;

-- Reporte final. Sale como error a propósito: así el editor lo muestra
-- y la transacción se descarta, sin dejar datos de prueba.
do $$
begin
  raise exception E'Resultados RLS (datos descartados):\n%',
    (select string_agg(line, E'\n' order by ts) from test_results);
end $$;
