-- Planes por cantidad de propiedades gestionadas.
-- extra_unit_price es el precio de cada unidad adicional por período del plan
-- (mensual o anual); en 0 cuando el plan no admite unidades adicionales.
alter table public.plans
  add column included_units integer not null default 1 check (included_units > 0),
  add column extra_unit_price numeric(10,2) not null default 0 check (extra_unit_price >= 0),
  add constraint plans_name_interval_key unique (name, billing_days_interval);

-- Unidades adicionales contratadas: es un dato del cliente, no del plan
alter table public.subscriptions
  add column extra_units integer not null default 0 check (extra_units >= 0);

insert into public.plans (name, price, billing_days_interval, included_units, extra_unit_price, description) values
  ('Básico',  4900.00, 30,  1,     0.00, 'Gestión de 1 propiedad, cobro mensual'),
  ('Básico', 49000.00, 365, 1,     0.00, 'Gestión de 1 propiedad, cobro anual'),
  ('Pro',     9900.00, 30,  3,     0.00, 'Gestión de 3 propiedades, cobro mensual'),
  ('Pro',    99000.00, 365, 3,     0.00, 'Gestión de 3 propiedades, cobro anual'),
  ('Max',    16900.00, 30,  6,  2500.00, 'Gestión de 6 propiedades y unidades adicionales, cobro mensual'),
  ('Max',   169000.00, 365, 6, 25000.00, 'Gestión de 6 propiedades y unidades adicionales, cobro anual');
