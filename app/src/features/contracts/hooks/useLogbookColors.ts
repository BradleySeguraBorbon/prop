import { useTheme } from '@/theme';

import type { LogbookKind } from '../logbook';

/** Color de cada grupo visual de la Bitácora, tono .soft del token `timelineNode` */
export function useLogbookColors(): Record<LogbookKind, string> {
  const { colors } = useTheme();
  return {
    pago: colors.semantic.info.soft,
    ticket: colors.semantic.warning.soft,
    contratoEvento: colors.semantic.success.soft,
  };
}
