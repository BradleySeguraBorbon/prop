import { Trans, useTranslation } from 'react-i18next';

import { Text, type TextProps } from '@/components/ui';

type LegalTextProps = {
  i18nKey: 'welcome.legal' | 'register.acceptTerms';
  color: string;
  linkColor: string;
  variant?: TextProps['variant'];
  align?: 'left' | 'center';
};

// Texto legal con Términos y Privacidad resaltados.
// Los enlaces reales se agregan cuando existan esas páginas.
export function LegalText({ i18nKey, color, linkColor, variant = 'bodySmall', align = 'left' }: LegalTextProps) {
  // El t del hook vuelve a renderizar al cambiar el idioma guardado; sin él, Trans puede quedarse
  // con el idioma del teléfono que había al montar la bienvenida
  const { t } = useTranslation('auth');
  const link = <Text variant={variant} weight="semibold" color={linkColor} />;

  return (
    <Text variant={variant} color={color} style={{ textAlign: align }}>
      <Trans t={t} i18nKey={i18nKey} components={{ terms: link, privacy: link }} />
    </Text>
  );
}
