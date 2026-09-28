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
