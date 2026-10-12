-- =====================================================================
-- Reseñas con revelación mutua.
-- La reseña de una parte queda oculta para la otra (y para el resto)
-- hasta que ambas envían la suya o vence el plazo: 14 días desde que
-- terminó el contrato. Después del plazo ya no se puede reseñar.
-- Como antes, las reseñas no dependen del plan: un propietario no puede
-- evitar una reseña negativa dejando vencer su suscripción.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Fecha real de fin del contrato y plazo para reseñar.
-- end_date es la fecha prevista; ended_at es cuándo terminó de verdad.
-- ---------------------------------------------------------------------
alter table public.contracts
  add column ended_at timestamptz,
  add column review_deadline timestamptz;

-- Contratos ya terminados: la fecha del último cambio de estado registrado
-- en la bitácora; si no hay (filas anteriores a los códigos), la prevista o
-- la de creación. Va antes de crear el trigger, que pisaría estos valores.
update public.contracts c
set ended_at = coalesce(
  (
    select max(e.created_at)
    from public.contract_events e
    where e.contract_id = c.id
      and e.event_code = 'contract.status_changed'
      and e.event_data ->> 'to' = c.status::text
  ),
  least(coalesce(c.end_date::timestamptz, c.created_at), now())
)
where c.status <> 'activo';

update public.contracts
set review_deadline = ended_at + interval '14 days'
where ended_at is not null;

-- Las fija siempre la base, sin importar lo que mande el cliente:
-- al terminar, ahora; al reactivar, se borran; en otro caso, se conservan.
-- El plazo de reseñas (14 días) se define solo aquí.
create function public.set_contract_ended_at()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.ended_at := case when new.status <> 'activo' then now() end;
  elsif old.status = 'activo' and new.status <> 'activo' then
    new.ended_at := now();
  elsif new.status = 'activo' then
    new.ended_at := null;
  else
    new.ended_at := old.ended_at;
  end if;

  new.review_deadline := new.ended_at + interval '14 days';
  return new;
end;
$$;

create trigger contracts_set_ended_at
  before insert or update on public.contracts
  for each row execute function public.set_contract_ended_at();

-- ---------------------------------------------------------------------
-- Comentario de hasta 280 caracteres, como los mensajes de tickets
-- ---------------------------------------------------------------------
alter table public.reviews
  add constraint reviews_comment_length check (char_length(comment) <= 280);

-- ---------------------------------------------------------------------
-- Funciones auxiliares
-- ---------------------------------------------------------------------

-- La otra parte del contrato para quien llama: el dueño si es el inquilino,
-- el inquilino si es el dueño; null si no es parte. Compara con owner_id a
-- propósito: la reseña es sobre la persona, no un permiso, así que un
-- gestor (aunque sea coadministrador) no reseña ni es reseñado.
create function public.contract_review_counterpart(p_contract_id uuid)
returns uuid
language sql stable
security definer set search_path = public
as $$
  select case
    when c.tenant_id = (select auth.uid()) then p.owner_id
    when p.owner_id = (select auth.uid()) then c.tenant_id
  end
  from contracts c
  join properties p on p.id = c.property_id
  where c.id = p_contract_id;
$$;

-- Reseñas del contrato visibles: ambas partes enviaron la suya o venció el plazo
create function public.are_reviews_revealed(p_contract_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select (select count(*) from reviews r where r.contract_id = p_contract_id) >= 2
    or exists (
      select 1 from contracts c
      where c.id = p_contract_id and c.review_deadline <= now()
    );
$$;

-- Si la otra parte ya envió su reseña, sin revelar nada de ella.
-- Solo responde true a una parte del contrato.
create function public.has_counterpart_reviewed(p_contract_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from reviews r
    where r.contract_id = p_contract_id
      and r.author_id = public.contract_review_counterpart(p_contract_id)
  );
$$;

revoke execute on function public.contract_review_counterpart(uuid) from public, anon;
grant execute on function public.contract_review_counterpart(uuid) to authenticated;

revoke execute on function public.are_reviews_revealed(uuid) from public, anon;
grant execute on function public.are_reviews_revealed(uuid) to authenticated;

revoke execute on function public.has_counterpart_reviewed(uuid) from public, anon;
grant execute on function public.has_counterpart_reviewed(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Guardia: solo contratos finalizados y dentro del plazo, con códigos
-- traducibles. A quien no es parte no le da pistas del contrato:
-- lo rechaza la política, sin código.
-- ---------------------------------------------------------------------
create function public.check_review()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_status contract_status;
  v_deadline timestamptz;
begin
  if public.contract_review_counterpart(new.contract_id) is null then
    return new;
  end if;

  select status, review_deadline into v_status, v_deadline
  from contracts where id = new.contract_id;

  if v_status <> 'finalizado' then
    raise exception 'CONTRACT_NOT_ENDED';
  end if;

  if v_deadline is null or now() >= v_deadline then
    raise exception 'REVIEW_WINDOW_CLOSED'
      using detail = jsonb_build_object('deadline', v_deadline)::text;
  end if;

  return new;
end;
$$;

create trigger reviews_check
  before insert on public.reviews
  for each row execute function public.check_review();

-- ---------------------------------------------------------------------
-- Políticas
-- ---------------------------------------------------------------------
drop policy "Contract parties can review each other" on public.reviews;
drop policy "Users can view reviews by role" on public.reviews;

-- Cada parte reseña a la otra. El estado y el plazo los revisa check_review.
create policy "Contract parties can review each other"
on public.reviews for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and recipient_id = public.contract_review_counterpart(contract_id)
);

-- El autor ve la suya siempre. Lo demás, solo cuando ya se reveló:
-- el destinatario, y por rol (un inquilino ve reseñas sobre propietarios
-- y un propietario sobre inquilinos; nadie sobre su mismo rol).
create policy "Users can view reviews by role"
on public.reviews for select
to authenticated
using (
  author_id = (select auth.uid())
  or (
    public.are_reviews_revealed(contract_id)
    and (
      recipient_id = (select auth.uid())
      or (
        (select public.user_role_of((select auth.uid()))) = 'inquilino'
        and public.user_role_of(recipient_id) = 'propietario'
      )
      or (
        (select public.user_role_of((select auth.uid()))) = 'propietario'
        and public.user_role_of(recipient_id) = 'inquilino'
      )
    )
  )
);
