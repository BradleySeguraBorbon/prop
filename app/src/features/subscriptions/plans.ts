import type { Tables } from '@/types/database';

export type Plan = Tables<'plans'>;
export type Period = 'monthly' | 'yearly';
export type PaymentMethod = 'tarjeta' | 'sinpe_movil';

/** Mismo día de gracia que `owner_active_units` en la base: 7 días después de vencer */
export const GRACE_DAYS = 7;

const MS_PER_DAY = 86_400_000;

/** Un plan por nombre, con su versión mensual y anual */
export type PlanFamily = {
  key: 'basic' | 'pro' | 'max';
  name: string;
  monthly: Plan | null;
  yearly: Plan | null;
};

const FAMILY_KEYS: Record<string, PlanFamily['key']> = { Básico: 'basic', Pro: 'pro', Max: 'max' };
export const RECOMMENDED: PlanFamily['key'] = 'pro';

/** `billing_days_interval` de 365 días es el plan anual; el resto, mensual */
export const periodOf = (plan: Plan): Period => (plan.billing_days_interval >= 365 ? 'yearly' : 'monthly');

export function groupPlans(plans: Plan[]): PlanFamily[] {
  const families = new Map<string, PlanFamily>();
  for (const plan of plans) {
    const key = FAMILY_KEYS[plan.name];
    if (!key) continue;
    const family = families.get(plan.name) ?? { key, name: plan.name, monthly: null, yearly: null };
    family[periodOf(plan) === 'yearly' ? 'yearly' : 'monthly'] = plan;
    families.set(plan.name, family);
  }
  return [...families.values()].sort((a, b) => (a.monthly?.price ?? 0) - (b.monthly?.price ?? 0));
}

/** Cuánto se ahorra al año pagando el plan anual en lugar de 12 mensuales */
export function yearlySavings(family: PlanFamily): number {
  if (!family.monthly || !family.yearly) return 0;
  return Math.max(0, family.monthly.price * 12 - family.yearly.price);
}

/** Total del checkout: el cliente solo lo muestra; el que cobra es `create_checkout` */
export function checkoutTotal(plan: Plan, extraUnits: number): number {
  return plan.price + extraUnits * plan.extra_unit_price;
}

export type CurrentSubscription = {
  planId: string;
  planName: string;
  period: Period;
  endDate: Date;
  /** Propiedades que cubre: las del plan más las adicionales */
  units: number;
  extraUnits: number;
  /** Venció hace menos de GRACE_DAYS: todavía vigente, pero por renovar */
  inGrace: boolean;
};

/**
 * La suscripción vigente más reciente, con la misma regla que `owner_active_units`:
 * activa y con menos de 7 días de vencida.
 */
export function toCurrentSubscription(
  rows: { plan_id: string; end_date: string; extra_units: number; status: string; plan: Plan | null }[],
  now = new Date(),
): CurrentSubscription | null {
  const limit = now.getTime() - GRACE_DAYS * MS_PER_DAY;
  const current = rows
    .filter((row) => row.status === 'activa' && row.plan && new Date(row.end_date).getTime() > limit)
    .sort((a, b) => new Date(b.end_date).getTime() - new Date(a.end_date).getTime())[0];
  if (!current?.plan) return null;

  const endDate = new Date(current.end_date);
  return {
    planId: current.plan_id,
    planName: current.plan.name,
    period: periodOf(current.plan),
    endDate,
    units: current.plan.included_units + current.extra_units,
    extraUnits: current.extra_units,
    inGrace: endDate.getTime() <= now.getTime(),
  };
}
