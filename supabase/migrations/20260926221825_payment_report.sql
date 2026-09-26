-- Nota o referencia opcional que el inquilino adjunta a su aviso de pago
alter table public.payments add column reference text;

-- Bitácora de pagos: se agrega el aviso del inquilino.
-- El coalesce evita que un estado futuro sin rama devuelva null y rompa el insert (title es not null).
create or replace function public.log_payment_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into contract_events (contract_id, event_type, title, actor_id, related_id)
    values (
      new.contract_id, 'pago',
      coalesce(
        case new.status
          when 'pagado'        then 'Pago registrado: '
          when 'atrasado'      then 'Pago atrasado: '
          when 'pendiente'     then 'Pago marcado como pendiente: '
          when 'por_confirmar' then 'Aviso de pago recibido: '
        end,
        'Pago actualizado: '
      ) || to_char(new.billing_month, 'MM/YYYY'),
      auth.uid(), new.id
    );
  end if;
  return new;
end;
$$;

-- Aviso de pago del inquilino.
-- Es una función y no una política de update: inquilino y propietario comparten el rol
-- authenticated, así que una política no podría impedir que el inquilino cambie
-- amount, billing_month o due_date. Aquí solo se tocan status, paid_at y reference.
-- El propietario (o gestor con permiso 'pagos') confirma pasando a 'pagado',
-- o rechaza devolviendo a 'pendiente' o 'atrasado', por la política de update normal.
create function public.report_payment(p_payment_id uuid, p_paid_at timestamptz, p_reference text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update payments p set
    status = 'por_confirmar',
    paid_at = p_paid_at,
    reference = p_reference
  from contracts c
  where p.id = p_payment_id
    and c.id = p.contract_id
    and c.tenant_id = (select auth.uid())
    and p.status in ('pendiente', 'atrasado');

  if not found then
    raise exception 'No se puede reportar el pago';
  end if;
end;
$$;

revoke execute on function public.report_payment(uuid, timestamptz, text) from public, anon;
grant execute on function public.report_payment(uuid, timestamptz, text) to authenticated;
