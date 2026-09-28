import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { EmptyState } from './EmptyState';
import { IconClock } from './icons';
import { Screen } from './Screen';
import { Text } from './Text';

type ComingSoonProps = {
  title: string;
  /** Contenido extra bajo el aviso (ej. cerrar sesión en el perfil provisional) */
  children?: ReactNode;
};

// Pestaña cuya pantalla todavía no existe: título y aviso de "Próximamente"
export function ComingSoon({ title, children }: ComingSoonProps) {
  const { t } = useTranslation();

  return (
    <Screen edges={['top', 'left', 'right']} style={styles.content}>
      <Text variant="h1" accessibilityRole="header">
        {title}
      </Text>
      <EmptyState icon={IconClock} title={t('comingSoon.title')} message={t('comingSoon.message')} />
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
});
