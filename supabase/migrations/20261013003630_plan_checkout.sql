-- =====================================================================
-- Checkout de planes.
-- La pasarela de pago está por definir, pero la base ya queda lista:
--   1. create_checkout (la llama la API con el JWT del propietario) registra una
--      transacción pendiente con lo que se compra y el monto calculado aquí.
--   2. complete_checkout (la llama solo el webhook de la API, con service_role)
--      cierra la transacción y, si se pagó, crea o renueva la suscripción.
-- El monto nunca lo manda el cliente: sale del plan y de las unidades adicionales.
-- =====================================================================

create type public.payment_method as enum ('tarjeta', 'sinpe_movil');

-- Qué compra cada transacción de suscripción
alter table public.transactions
  add column plan_id uuid references public.plans(id),
  add column extra_units integer not null default 0 check (extra_units >= 0),
  add column payment_method public.payment_method,
  add constraint transactions_subscription_has_plan check (type <> 'suscripcion' or plan_id is not null);

-- =====================================================================
-- Inicio del checkout (propietario)
-- =====================================================================

create function public.create_checkout(
  p_plan_id uuid,
  p_extra_units integer,
  p_payment_method public.payment_method
)
returns table (transaction_id uuid, amount numeric)
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_plan plans%rowtype;
  v_managed integer;
  v_amount numeric(10,2);
  v_transaction_id uuid;
begin
  if not exists (select 1 from users where id = v_user_id and role = 'propietario') then
    raise exception 'CHECKOUT_OWNER_ONLY';
  end if;

  select * into v_plan from plans where id = p_plan_id;
  if not found then
    raise exception 'PLAN_NOT_FOUND';
  end if;

  if p_extra_units < 0 or (p_extra_units > 0 and v_plan.extra_unit_price = 0) then
    raise exception 'PLAN_EXTRA_UNITS_NOT_ALLOWED';
  end if;

  -- No se puede bajar a un plan que cubre menos de lo que ya está gestionando:
  -- primero se desmarcan propiedades en la selección del plan
  select count(*) into v_managed from properties where owner_id = v_user_id and is_managed;
  if v_managed > v_plan.included_units + p_extra_units then
    raise exception 'PLAN_BELOW_MANAGED'
      using detail = jsonb_build_object('managed', v_managed, 'limit', v_plan.included_units + p_extra_units)::text;
  end if;

  v_amount := v_plan.price + p_extra_units * v_plan.extra_unit_price;

  insert into transactions (user_id, type, amount, plan_id, extra_units, payment_method)
  values (v_user_id, 'suscripcion', v_amount, v_plan.id, p_extra_units, p_payment_method)
  returning id into v_transaction_id;

  return query select v_transaction_id, v_amount;
end;
$$;

revoke execute on function public.create_checkout(uuid, integer, public.payment_method) from public, anon;
grant execute on function public.create_checkout(uuid, integer, public.payment_method) to authenticated;

-- =====================================================================
-- Cierre del checkout (webhook de la pasarela)
-- Idempotente: las pasarelas reenvían los avisos, y una transacción ya cerrada no cambia.
-- =====================================================================

create function public.complete_checkout(
  p_transaction_id uuid,
  p_paid boolean,
  p_gateway_reference text default null
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_transaction transactions%rowtype;
  v_plan plans%rowtype;
  v_current subscriptions%rowtype;
  v_subscription_id uuid;
begin
  select * into v_transaction from transactions where id = p_transaction_id for update;
  if not found or v_transaction.type <> 'suscripcion' then
    raise exception 'TRANSACTION_NOT_FOUND';
  end if;

  if v_transaction.payment_status <> 'pendiente' then
    return;
  end if;

  if not p_paid then
    update transactions set payment_status = 'fallido', gateway_reference = p_gateway_reference
    where id = v_transaction.id;
    return;
  end if;

  select * into v_plan from plans where id = v_transaction.plan_id;

  -- Las vencidas dejan de figurar como activas
  update subscriptions set status = 'vencida'
  where owner_id = v_transaction.user_id and status = 'activa' and end_date <= now();

  select * into v_current from subscriptions
  where owner_id = v_transaction.user_id and status = 'activa'
  order by end_date desc
  limit 1;

  if found and v_current.plan_id = v_plan.id then
    -- Renovación del mismo plan: se suma el período al final del actual
    update subscriptions set
      end_date = end_date + make_interval(days => v_plan.billing_days_interval),
      extra_units = v_transaction.extra_units
    where id = v_current.id
    returning id into v_subscription_id;
  else
    -- Plan nuevo o distinto: reemplaza al actual y empieza hoy (sin prorrateo)
    update subscriptions set status = 'cancelada'
    where owner_id = v_transaction.user_id and status = 'activa';

    insert into subscriptions (plan_id, owner_id, start_date, end_date, extra_units)
    values (
      v_plan.id,
      v_transaction.user_id,
      now(),
      now() + make_interval(days => v_plan.billing_days_interval),
      v_transaction.extra_units
    )
    returning id into v_subscription_id;
  end if;

  update transactions set
    payment_status = 'completado',
    gateway_reference = p_gateway_reference,
    subscription_id = v_subscription_id
  where id = v_transaction.id;
end;
$$;

-- Solo el backend, sin usuario: nunca desde la app
revoke execute on function public.complete_checkout(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.complete_checkout(uuid, boolean, text) to service_role;
