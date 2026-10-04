import { supabase } from '@/lib/supabase';

/**
 * Pagos de un contrato con lo que necesita su pantalla. Antes de leer, completa
 * las cuotas de los próximos 12 meses en contratos sin fin (ensure_contract_payments
 * no hace nada si quien mira no puede ver los pagos o si no hay plan vigente).
 * Pueden verlos el inquilino y quien tiene `pagos`; el gestor de mantenimiento no.
 */
export async function fetchContractPaymentsScreen(contractId: string) {
  const ensure = await supabase.rpc('ensure_contract_payments', { p_contract_id: contractId });
  if (ensure.error) throw ensure.error;

  const [contract, payments, canManage, isActive] = await Promise.all([
    supabase
      .from('contracts')
      .select('id, status, tenant_id, property:properties(id, title, owner:users(name, last_name)), tenant:users(name, last_name)')
      .eq('id', contractId)
      .maybeSingle(),
    supabase
      .from('payments')
      .select('id, billing_month, due_date, amount, status, paid_at, reported_at, reference')
      .eq('contract_id', contractId)
      .order('billing_month', { ascending: false }),
    supabase.rpc('has_contract_property_permission', { p_contract_id: contractId, p_permission: 'pagos' }),
    supabase.rpc('is_contract_active', { p_contract_id: contractId }),
  ]);

  if (contract.error) throw contract.error;
  if (payments.error) throw payments.error;
  if (canManage.error) throw canManage.error;
  if (isActive.error) throw isActive.error;
  if (!contract.data || !contract.data.property) return null;

  return {
    contract: { ...contract.data, property: contract.data.property },
    payments: payments.data,
    /** Dueño o gestor con `pagos`: confirma, rechaza y marca pagado */
    canManage: canManage.data,
    /** Plan vigente: sin él nadie escribe */
    isActive: isActive.data,
  };
}

export type PaymentsScreenData = NonNullable<Awaited<ReturnType<typeof fetchContractPaymentsScreen>>>;
export type Payment = PaymentsScreenData['payments'][number];

/** Confirma el aviso del inquilino; el pago queda registrado con su fecha */
export async function confirmPayment(paymentId: string) {
  const { error } = await supabase.from('payments').update({ status: 'pagado' }).eq('id', paymentId);
  if (error) throw error;
}

/** Rechaza el aviso: la cuota vuelve a pendiente y se borra lo que informó el inquilino */
export async function rejectPayment(paymentId: string) {
  const { error } = await supabase
    .from('payments')
    .update({ status: 'pendiente', paid_at: null, reference: null, reported_at: null })
    .eq('id', paymentId);
  if (error) throw error;
}

/** El dueño registra un pago sin aviso del inquilino, con fecha de hoy */
export async function markPaymentPaid(paymentId: string) {
  const { error } = await supabase
    .from('payments')
    .update({ status: 'pagado', paid_at: new Date().toISOString() })
    .eq('id', paymentId);
  if (error) throw error;
}

/** Aviso de pago del inquilino: fecha en que pagó ("YYYY-MM-DD") y una nota opcional */
export async function reportPayment(paymentId: string, paidOn: string, reference: string | null) {
  const [year, month, day] = paidOn.split('-').map(Number);
  const { error } = await supabase.rpc('report_payment', {
    p_payment_id: paymentId,
    // Mediodía local: el día no cambia al pasar a UTC
    p_paid_at: new Date(year, month - 1, day, 12).toISOString(),
    p_reference: reference ?? undefined,
  });
  if (error) throw error;
}
