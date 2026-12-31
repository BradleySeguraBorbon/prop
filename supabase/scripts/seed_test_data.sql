-- =====================================================================
-- Datos de prueba de Prop
-- Ejecutar en el SQL Editor de Supabase. No es una migración: son datos
-- de desarrollo y no deben existir en una base de producción.
-- Se puede ejecutar más de una vez: no duplica cuentas ni ubicaciones.
--
-- Before running it, replace the v_password value below. Never commit the
-- real password. Accounts that already exist keep theirs.
--
-- Cuentas creadas:
--   propietario@prop.test    propietario
--   inquilino@prop.test      inquilino
--   buscador@prop.test       inquilino (nunca tiene contrato: ver el inicio sin contrato)
--   mantenimiento@prop.test  gestor
--   coadmin@prop.test        gestor
-- =====================================================================

-- Cuentas de Auth. El trigger handle_new_user crea su fila en public.users
-- con el rol que va en raw_user_meta_data.
do $$
declare
  v_user record;
  v_id uuid;
  v_password text := 'CHANGE_ME';
begin
  -- Local database: `db reset` leaves the password in this table (see seed.local.example.sql)
  if to_regclass('public.local_seed_password') is not null then
    execute 'select password from public.local_seed_password' into v_password;
    execute 'drop table public.local_seed_password';
  end if;

  if v_password = 'CHANGE_ME' then
    raise exception 'TEST_PASSWORD_NOT_SET'
      using hint = 'Local: set it in supabase/seed.local.sql. SQL Editor: replace the v_password value.';
  end if;

  for v_user in
    select * from (values
      ('propietario@prop.test',   'Bradley', 'Propietario', 'propietario'),
      ('inquilino@prop.test',     'Irene', 'Inquilina',     'inquilino'),
      ('buscador@prop.test',      'Bruno', 'Buscador',      'inquilino'),
      ('mantenimiento@prop.test', 'Mario', 'Mantenimiento', 'gestor'),
      ('coadmin@prop.test',       'Carla', 'Coadmin',       'gestor')
    ) as t (email, name, last_name, role)
  loop
    if not exists (select 1 from auth.users where email = v_user.email) then
      v_id := gen_random_uuid();

      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, email_change, email_change_token_new, recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
        v_user.email, extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}',
        jsonb_build_object('name', v_user.name, 'last_name', v_user.last_name, 'role', v_user.role),
        now(), now(), '', '', '', ''
      );

      insert into auth.identities (
        id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
      ) values (
        gen_random_uuid(), v_id, v_id::text,
        jsonb_build_object('sub', v_id::text, 'email', v_user.email, 'email_verified', true),
        'email', now(), now(), now()
      );
    end if;
  end loop;
end $$;

-- Suscripción Pro anual vigente para el propietario de prueba (3 propiedades gestionadas)
insert into public.subscriptions (plan_id, owner_id, end_date)
select pl.id, au.id, now() + interval '1 year'
from auth.users au
cross join public.plans pl
where au.email = 'propietario@prop.test'
  and pl.name = 'Pro' and pl.billing_days_interval = 365
  and not exists (
    select 1 from public.subscriptions s
    where s.owner_id = au.id and s.status = 'activa' and s.end_date > now()
  );

-- Ubicaciones de ejemplo en la Zona Sur
insert into public.locations (country, admin_area_1, admin_area_2, locality, latitude, longitude, formatted_address)
select *
from (values
  ('Costa Rica', 'San José',   'Pérez Zeledón', 'San Isidro de El General', 9.372700, -83.703700, 'San Isidro de El General, Pérez Zeledón, San José'),
  ('Costa Rica', 'Puntarenas', 'Buenos Aires',  'Buenos Aires',             9.166000, -83.333000, 'Buenos Aires, Puntarenas'),
  ('Costa Rica', 'Puntarenas', 'Osa',           'Ciudad Cortés',            8.960000, -83.530000, 'Ciudad Cortés, Osa, Puntarenas')
) as t (country, admin_area_1, admin_area_2, locality, latitude, longitude, formatted_address)
where not exists (
  select 1 from public.locations l where l.locality = t.locality
);

-- Distrito de cada ubicación de ejemplo (códigos del IGN), para que el filtro
-- de zona de la búsqueda las encuentre. Requiere el catálogo admin_divisions.
update public.locations l
set admin_division_id = d.id
from (values
  ('San Isidro de El General', '11901'),
  ('Buenos Aires',             '60301'),
  ('Ciudad Cortés',            '60501')
) as t (locality, code)
join public.admin_divisions d on d.country_code = 'CR' and d.code = t.code
where l.locality = t.locality
  and l.admin_division_id is null;

-- Confirmación: las 5 cuentas con su rol
select au.email, u.role
from auth.users au
join public.users u on u.id = au.id
where au.email like '%@prop.test'
order by au.email;
