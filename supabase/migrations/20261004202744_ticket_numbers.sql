-- Número correlativo del ticket dentro de su contrato (#1, #2…), el que muestra la app.
-- Lo asigna un trigger; el cliente no lo fija ni lo cambia (los grants por columna
-- de tickets no lo incluyen).
alter table public.tickets
  add column number integer;

-- Tickets existentes: en orden de creación dentro de cada contrato
update public.tickets t
set number = n.number
from (
  select id, row_number() over (partition by contract_id order by created_at, id) as number
  from public.tickets
) n
where n.id = t.id;

alter table public.tickets
  alter column number set not null,
  add constraint tickets_contract_number_key unique (contract_id, number);

-- Siguiente número del contrato. Bloquea la fila del contrato para que dos
-- tickets creados a la vez no reciban el mismo número.
create function public.set_ticket_number()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  perform 1 from contracts where id = new.contract_id for update;

  select coalesce(max(number), 0) + 1
  into new.number
  from tickets
  where contract_id = new.contract_id;

  return new;
end;
$$;

revoke execute on function public.set_ticket_number() from public, anon;

create trigger tickets_set_number
  before insert on public.tickets
  for each row execute function public.set_ticket_number();
