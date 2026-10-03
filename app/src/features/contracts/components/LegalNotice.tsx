import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

// Aviso breve: la app apoya el proceso del contrato, pero no es un contrato legal
export function LegalNotice() {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();

  return (
    <Text variant="caption" color={colors.text.muted}>
      {t('legalNotice')}
    </Text>
  );
}
