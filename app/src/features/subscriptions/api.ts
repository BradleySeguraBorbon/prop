import { coverPhotoUrl } from '@/features/properties/api';
import { apiFetch } from '@/lib/api';
import { supabase } from '@/lib/supabase';

import { toCurrentSubscription, type PaymentMethod } from './plans';

/** Los seis planes (RLS: cualquier usuario autenticado los lee) */
export async function fetchPlans() {
  const { data, error } = await supabase.from('plans').select('*').order('price');
  if (error) throw error;
  return data;
}

/** Suscripción vigente del propietario (null si no tiene) */
export async function fetchCurrentSubscription(ownerId: string) {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('plan_id, end_date, extra_units, status, plan:plans(*)')
    .eq('owner_id', ownerId)
    .eq('status', 'activa');
  if (error) throw error;
  return toCurrentSubscription(data);
}

/** Cuántas propiedades gestiona hoy, para no dejar bajar a un plan que no las cubre */
export async function countManagedProperties(ownerId: string) {
  const { count, error } = await supabase
    .from('properties')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', ownerId)
    .eq('is_managed', true);
  if (error) throw error;
  return count ?? 0;
}

/** Todas las propiedades del dueño con su bandera de gestión */
export async function fetchPropertiesToManage(ownerId: string) {
  const { data, error } = await supabase
    .from('properties')
    .select('id, title, status, is_managed, location:locations(locality, admin_area_2), photos:property_photos(url, sort_order)')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(({ photos, ...property }) => ({ ...property, photoUrl: coverPhotoUrl(photos) }));
}

/** Marca o desmarca una propiedad; el trigger de la base valida el límite del plan */
export async function setPropertyManaged(propertyId: string, isManaged: boolean) {
  const { error } = await supabase.from('properties').update({ is_managed: isManaged }).eq('id', propertyId);
  if (error) throw error;
}

export type CheckoutResult = { transactionId: string; amount: number; paymentUrl: string };

/**
 * Inicia el pago por la API: la base calcula el monto y la pasarela devuelve dónde pagar.
 * Mientras no haya pasarela, responde PAYMENT_GATEWAY_UNAVAILABLE.
 */
export function startCheckout(input: { planId: string; extraUnits: number; method: PaymentMethod }) {
  return apiFetch<CheckoutResult>('/checkout', { method: 'POST', body: input });
}
