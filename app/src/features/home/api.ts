import { supabase } from '@/lib/supabase';

/**
 * Consultas del inicio. RLS ya limita tickets y pagos a las propiedades
 * donde el usuario es dueño o gestor, así que aquí solo se filtra por estado.
 * Las propiedades sí se filtran: las publicadas son visibles para todos.
 */

export async function fetchOwnerHome(ownerId: string) {
  const [properties, tickets, payments] = await Promise.all([
    supabase.from('properties').select('id, status').eq('owner_id', ownerId),
    supabase
      .from('tickets')
      .select('id, contract:contracts!inner(property:properties!inner(id, title))')
      .eq('contract.status', 'activo')
      .neq('status', 'resuelto'),
    supabase
      .from('payments')
      .select('id, status, due_date, contract:contracts!inner(status, property:properties!inner(id, title))')
      .eq('contract.status', 'activo')
      .in('status', ['pendiente', 'atrasado', 'por_confirmar'])
      .order('due_date'),
  ]);

  if (properties.error) throw properties.error;
  if (tickets.error) throw tickets.error;
  if (payments.error) throw payments.error;
  return { properties: properties.data, tickets: tickets.data, payments: payments.data };
}

export async function fetchManagerHome(managerId: string) {
  const [assignments, tickets] = await Promise.all([
    supabase.from('property_managers').select('status').eq('manager_id', managerId).in('status', ['activo', 'pendiente']),
    supabase
      .from('tickets')
      .select('id, title, assignee_id, scheduled_for, contract:contracts!inner(property:properties!inner(id, title))')
      .eq('contract.status', 'activo')
      .neq('status', 'resuelto'),
  ]);

  if (assignments.error) throw assignments.error;
  if (tickets.error) throw tickets.error;
  return { assignments: assignments.data, tickets: tickets.data };
}

/** Propiedades publicadas para quien busca: primero las destacadas, luego las más nuevas */
export async function fetchRecommendedProperties(limit: number) {
  const { data, error } = await supabase
    .from('properties')
    .select('id, title, monthly_price, photos:property_photos(url, sort_order)')
    .eq('status', 'publicada')
    .order('is_featured', { ascending: false })
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) throw error;
  return data.map(({ photos, ...property }) => ({
    ...property,
    photoUrl: [...photos].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null,
  }));
}

export type RecommendedProperty = Awaited<ReturnType<typeof fetchRecommendedProperties>>[number];
