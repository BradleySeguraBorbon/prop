-- Creación, edición y cambio de estado del contrato en bitácora
create function public.log_contract_event()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_changes text;
begin
  if tg_op = 'INSERT' then
    insert into contract_events (contract_id, event_type, title, description, actor_id, related_id)
    values (
      new.id, 'contrato', 'Contrato creado',
      'Monto mensual: ' || new.monthly_amount || E'\nDía de pago: ' || new.payment_day,
      auth.uid(), new.id
    );
    return new;
  end if;

  -- Edición de términos: solo los campos que cambiaron
  v_changes := concat_ws(E'\n',
    case when new.monthly_amount is distinct from old.monthly_amount
      then 'Monto mensual: ' || old.monthly_amount || ' → ' || new.monthly_amount end,
    case when new.payment_day is distinct from old.payment_day
      then 'Día de pago: ' || old.payment_day || ' → ' || new.payment_day end,
    case when new.start_date is distinct from old.start_date
      then 'Inicio: ' || to_char(old.start_date, 'DD/MM/YYYY') || ' → ' || to_char(new.start_date, 'DD/MM/YYYY') end,
    case when new.end_date is distinct from old.end_date
      then 'Fin: ' || coalesce(to_char(old.end_date, 'DD/MM/YYYY'), 'sin definir')
                   || ' → ' || coalesce(to_char(new.end_date, 'DD/MM/YYYY'), 'sin definir') end
  );

  if v_changes <> '' then
    insert into contract_events (contract_id, event_type, title, description, actor_id, related_id)
    values (new.id, 'contrato', 'Contrato editado', v_changes, auth.uid(), new.id);
  end if;

  -- Cambio de estado
  if new.status is distinct from old.status then
    insert into contract_events (contract_id, event_type, title, actor_id, related_id)
    values (new.id, 'contrato', 'Contrato ' || new.status::text, auth.uid(), new.id);
  end if;

  return new;
end;
$$;

create trigger contracts_log
  after insert or update of monthly_amount, payment_day, start_date, end_date, status
  on public.contracts
  for each row execute function public.log_contract_event();