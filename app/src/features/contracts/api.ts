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
// términos y el contrato se crea cuando el inquilino acepta (ver README raíz).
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
      `id, created_at,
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
      `id, status, created_at, responded_at, start_date, end_date, monthly_amount, payment_day, tenant_id,
      property:properties(id, title, location:locations(locality, admin_area_2), photos:property_photos(url, sort_order)),
      requester:users!contract_requests_requested_by_fkey(name, last_name),
      tenant:users!contract_requests_tenant_id_fkey(name, last_name)`,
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
