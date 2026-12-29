import { supabase } from '@/lib/supabase';

/**
 * Contrato activo del inquilino, con la propiedad y su ubicación.
 * Nada impide en la base que tenga más de uno: se toma el más reciente.
 */
export async function fetchActiveContract(tenantId: string) {
  const { data, error } = await supabase
    .from('contracts')
    .select(
      'id, start_date, end_date, monthly_amount, payment_day, property:properties(id, title, location:locations(locality, admin_area_2))',
    )
    .eq('tenant_id', tenantId)
    .eq('status', 'activo')
    .order('start_date', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export type ActiveContract = NonNullable<Awaited<ReturnType<typeof fetchActiveContract>>>;

/** Pagos del contrato: bastan para saber qué meses están cubiertos y si hay atrasos */
export async function fetchContractPayments(contractId: string) {
  const { data, error } = await supabase
    .from('payments')
    .select('billing_month, due_date, status')
    .eq('contract_id', contractId);

  if (error) throw error;
  return data;
}

export type ContractPayment = Awaited<ReturnType<typeof fetchContractPayments>>[number];

/** Últimos eventos de la bitácora del contrato */
export async function fetchRecentEvents(contractId: string, limit: number) {
  const { data, error } = await supabase
    .from('contract_events')
    .select('id, event_type, event_code, event_data, title, created_at')
    .eq('contract_id', contractId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data;
}

export type ContractEvent = Awaited<ReturnType<typeof fetchRecentEvents>>[number];

/** Cantidad de tickets sin resolver del contrato */
export async function countOpenTickets(contractId: string) {
  const { count, error } = await supabase
    .from('tickets')
    .select('id', { count: 'exact', head: true })
    .eq('contract_id', contractId)
    .neq('status', 'resuelto');

  if (error) throw error;
  return count ?? 0;
}

// ---------------------------------------------------------------------
// Solicitudes de contrato: el dueño (o un gestor con 'contrato') propone los
// términos y el contrato se crea cuando el inquilino acepta (ver docs/database.md).
// ---------------------------------------------------------------------

/**
 * Lo que necesita la pantalla de nueva solicitud: la propiedad (con su precio
 * para prellenar el monto), si quien mira gestiona contratos, si el plan está
 * vigente y si ya hay un contrato activo o una solicitud pendiente.
 */
export async function fetchContractRequestContext(propertyId: string) {
  const [property, canContract, isActive] = await Promise.all([
    supabase
      .from('properties')
      .select('id, title, monthly_price, contracts(id), requests:contract_requests(id)')
      .eq('id', propertyId)
      .eq('contracts.status', 'activo')
      .eq('requests.status', 'pendiente')
      .maybeSingle(),
    supabase.rpc('has_property_permission', { p_property_id: propertyId, p_permission: 'contrato' }),
    supabase.rpc('is_property_active', { p_property_id: propertyId }),
  ]);

  if (property.error) throw property.error;
  if (canContract.error) throw canContract.error;
  if (isActive.error) throw isActive.error;
  if (!property.data) return null;

  const { contracts, requests, ...rest } = property.data;
  return {
    property: rest,
    canContract: canContract.data,
    isActive: isActive.data,
    hasActiveContract: contracts.length > 0,
    hasPendingRequest: requests.length > 0,
  };
}

export type ContractRequestInput = {
  propertyId: string;
  tenantId: string;
  /** Contrato terminado que se reactiva; sin él, la solicitud crea uno nuevo */
  contractId?: string;
  /** "YYYY-MM-DD" */
  startDate: string;
  endDate: string | null;
  monthlyAmount: number;
  paymentDay: number;
};

/** Envía la solicitud; la base valida el rol del inquilino y los contratos activos */
export async function createContractRequest(input: ContractRequestInput) {
  const { error } = await supabase.from('contract_requests').insert({
    property_id: input.propertyId,
    tenant_id: input.tenantId,
    contract_id: input.contractId ?? null,
    start_date: input.startDate,
    end_date: input.endDate,
    monthly_amount: input.monthlyAmount,
    payment_day: input.paymentDay,
  });
  if (error) throw error;
}

export async function cancelContractRequest(requestId: string) {
  const { error } = await supabase.rpc('cancel_contract_request', { p_request_id: requestId });
  if (error) throw error;
}

/** El inquilino acepta (se crea el contrato) o rechaza */
export async function respondContractRequest(requestId: string, accept: boolean) {
  const { error } = await supabase.rpc('respond_contract_request', { p_request_id: requestId, p_accept: accept });
  if (error) throw error;
}

/**
 * Solicitudes pendientes del inquilino, la más reciente primero, con la
 * propiedad y quién la envió. Los términos y la respuesta van en el detalle.
 */
export async function fetchTenantRequests(tenantId: string) {
  const { data, error } = await supabase
    .from('contract_requests')
    .select(
      `id, created_at, contract_id,
      property:properties(id, title, location:locations(locality, admin_area_2), photos:property_photos(url, sort_order)),
      requester:users!contract_requests_requested_by_fkey(name, last_name)`,
    )
    .eq('tenant_id', tenantId)
    .eq('status', 'pendiente')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export type TenantRequest = Awaited<ReturnType<typeof fetchTenantRequests>>[number];

/**
 * Detalle de una solicitud, para el inquilino y para quien gestiona contratos
 * en la propiedad (RLS no la muestra a nadie más). Trae qué puede hacer quien
 * mira: cancelar (permiso `contrato`) o responder (es el inquilino y hay plan).
 */
export async function fetchContractRequest(requestId: string, userId: string) {
  const { data, error } = await supabase
    .from('contract_requests')
    .select(
      `id, status, created_at, responded_at, start_date, end_date, monthly_amount, payment_day, tenant_id, contract_id,
      property:properties(id, title, location:locations(locality, admin_area_2), photos:property_photos(url, sort_order)),
      requester:users!contract_requests_requested_by_fkey(name, last_name),
      tenant:users!contract_requests_tenant_id_fkey(name, last_name, profile_photo)`,
    )
    .eq('id', requestId)
    .maybeSingle();

  if (error) throw error;
  if (!data || !data.property) return null;

  const [canContract, isActive] = await Promise.all([
    supabase.rpc('has_property_permission', { p_property_id: data.property.id, p_permission: 'contrato' }),
    supabase.rpc('is_property_active', { p_property_id: data.property.id }),
  ]);
  if (canContract.error) throw canContract.error;
  if (isActive.error) throw isActive.error;

  const isPending = data.status === 'pendiente';
  const isTenant = data.tenant_id === userId;
  return {
    request: { ...data, property: data.property },
    isTenant,
    canRespond: isPending && isTenant,
    /** Sin plan vigente la base no deja aceptar: se avisa en lugar de los botones */
    isActive: isActive.data,
    canCancel: isPending && canContract.data,
  };
}

export type ContractRequestDetail = NonNullable<Awaited<ReturnType<typeof fetchContractRequest>>>;

// ---------------------------------------------------------------------
// Gestión de contrato
// ---------------------------------------------------------------------

/**
 * Contrato con su propiedad, el dueño y el inquilino, más lo que alimenta la
 * pantalla: pagos, tickets y eventos manuales (para el calendario), si quien
 * mira tiene `contrato` y si la propiedad tiene plan vigente.
 */
export async function fetchContractDetail(contractId: string) {
  const { data: contract, error } = await supabase
    .from('contracts')
    .select(
      `id, status, start_date, end_date, monthly_amount, payment_day, tenant_id,
      property:properties(id, title, owner_id, location:locations(locality, admin_area_2), owner:users(name, last_name, profile_photo)),
      tenant:users(name, last_name, profile_photo)`,
    )
    .eq('id', contractId)
    .maybeSingle();

  if (error) throw error;
  if (!contract || !contract.property) return null;

  // Completa las cuotas de los próximos 12 meses; no hace nada sin permiso de ver pagos o sin plan
  const ensure = await supabase.rpc('ensure_contract_payments', { p_contract_id: contractId });
  if (ensure.error) throw ensure.error;

  const propertyId = contract.property.id;
  const [canContract, canPayments, isActive, payments, tickets, events] = await Promise.all([
    supabase.rpc('has_property_permission', { p_property_id: propertyId, p_permission: 'contrato' }),
    supabase.rpc('has_property_permission', { p_property_id: propertyId, p_permission: 'pagos' }),
    supabase.rpc('is_property_active', { p_property_id: propertyId }),
    fetchContractPayments(contractId),
    supabase.from('tickets').select('id, title, status, created_at, scheduled_for').eq('contract_id', contractId),
    supabase
      .from('contract_events')
      .select('id, title, description, occurred_on')
      .eq('contract_id', contractId)
      .eq('event_type', 'evento')
      .order('occurred_on'),
  ]);

  if (canContract.error) throw canContract.error;
  if (canPayments.error) throw canPayments.error;
  if (isActive.error) throw isActive.error;
  if (tickets.error) throw tickets.error;
  if (events.error) throw events.error;

  return {
    contract: { ...contract, property: contract.property },
    canContract: canContract.data,
    /** Permiso `pagos` en la propiedad (el inquilino ve sus pagos aunque no lo tenga) */
    canPayments: canPayments.data,
    isActive: isActive.data,
    payments,
    tickets: tickets.data,
    events: events.data,
  };
}

export type ContractDetail = NonNullable<Awaited<ReturnType<typeof fetchContractDetail>>>;

export type ContractTermsInput = Pick<ContractRequestInput, 'startDate' | 'endDate' | 'monthlyAmount' | 'paymentDay'>;

/** Edita los términos. Se aplica sin la aceptación del inquilino; queda en la bitácora (contract.edited) */
export async function updateContractTerms(contractId: string, terms: ContractTermsInput) {
  const { error } = await supabase
    .from('contracts')
    .update({
      start_date: terms.startDate,
      end_date: terms.endDate,
      monthly_amount: terms.monthlyAmount,
      payment_day: terms.paymentDay,
    })
    .eq('id', contractId);
  if (error) throw error;
}

/**
 * Finaliza el contrato; la propiedad pasa a pausada. Es la única forma de
 * terminarlo desde la app: `cancelado` sigue en el enum, pero no se usa.
 */
export async function endContract(contractId: string) {
  const { error } = await supabase.from('contracts').update({ status: 'finalizado' }).eq('id', contractId);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Bitácora: línea de tiempo unificada de TODOS los event_type (pago, ticket,
// contrato, evento), a diferencia de `fetchContractDetail` que solo trae los
// manuales (para el calendario). Orden real: occurred_on, con created_at
// como desempate dentro del mismo día (ver app/src/features/contracts/logbook.ts).
// ---------------------------------------------------------------------

/** Todos los eventos del contrato, para la Bitácora */
export async function fetchContractLogbook(contractId: string) {
  const { data, error } = await supabase
    .from('contract_events')
    .select(
      `id, event_type, event_code, event_data, title, description, occurred_on, created_at, actor_id,
      actor:users(name, last_name)`,
    )
    .eq('contract_id', contractId)
    .order('occurred_on', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data;
}

export type LogbookEvent = Awaited<ReturnType<typeof fetchContractLogbook>>[number];

export type ContractEventInput = {
  title: string;
  description: string | null;
  /** "YYYY-MM-DD": día en que ocurrió u ocurrirá */
  occurredOn: string;
};

/** Evento manual de la bitácora; solo quien tiene `contrato` */
export async function addContractEvent(contractId: string, actorId: string, input: ContractEventInput) {
  const { error } = await supabase.from('contract_events').insert({
    contract_id: contractId,
    event_type: 'evento',
    actor_id: actorId,
    title: input.title,
    description: input.description,
    occurred_on: input.occurredOn,
  });
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Historial: contratos finalizados
// ---------------------------------------------------------------------

type ContractHistoryFilter = {
  /** Historial del inquilino: solo sus contratos */
  tenantId?: string;
  /** Historial de una propiedad (dueño y gestor); sin él, el de todas las que ve */
  propertyId?: string;
};

/**
 * Contratos finalizados, el que terminó más recientemente primero (`ended_at`), con la
 * propiedad (foto y dueño), el inquilino y los autores de sus reseñas (RLS siempre deja
 * ver la propia, así se sabe si falta la tuya). RLS ya limita al inquilino a los
 * suyos y al gestor a las propiedades que tiene asignadas. Con `propertyId`
 * trae también el título de la propiedad para el encabezado, aunque no haya contratos.
 */
export async function fetchContractHistory({ tenantId, propertyId }: ContractHistoryFilter) {
  let query = supabase
    .from('contracts')
    .select(
      `id, start_date, end_date, ended_at, monthly_amount, tenant_id, review_deadline,
      property:properties(id, title, owner_id, owner:users(name, last_name, profile_photo), photos:property_photos(url, sort_order)),
      tenant:users(name, last_name, profile_photo),
      reviews(author_id)`,
    )
    .eq('status', 'finalizado')
    .order('ended_at', { ascending: false, nullsFirst: false })
    .order('start_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (tenantId) query = query.eq('tenant_id', tenantId);
  if (propertyId) query = query.eq('property_id', propertyId);

  const [contracts, property] = await Promise.all([
    query,
    propertyId ? supabase.from('properties').select('title').eq('id', propertyId).maybeSingle() : null,
  ]);

  if (contracts.error) throw contracts.error;
  if (property?.error) throw property.error;

  return { contracts: contracts.data, propertyTitle: property?.data?.title ?? null };
}

export type ContractHistory = Awaited<ReturnType<typeof fetchContractHistory>>;
export type HistoryContract = ContractHistory['contracts'][number];
