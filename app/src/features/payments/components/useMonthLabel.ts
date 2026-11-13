import { useFormatters } from '@/lib/format';

/** "2026-09-01" → "Septiembre de 2026" / "September 2026", con mayúscula inicial como en los mockups */
export function useMonthLabel() {
  const format = useFormatters();

  return (billingMonth: string) => {
    const label = format.month(billingMonth.slice(0, 7));
    return label.charAt(0).toUpperCase() + label.slice(1);
  };
}
