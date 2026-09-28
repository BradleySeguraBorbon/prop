import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState, IconAlertCircle, Screen } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

import { HomeHeader } from './HomeHeader';

type HomeScaffoldProps = {
  title: string;
  isLoading: boolean;
  /** Error de la primera carga; si ya hay datos, se siguen mostrando */
  error: unknown;
  hasData: boolean;
  onRetry: () => void;
  children: ReactNode;
};

// Estructura común de los cuatro inicios: encabezado, carga, error y contenido
export function HomeScaffold({ title, isLoading, error, hasData, onRetry, children }: HomeScaffoldProps) {
  const { t } = useTranslation();
  const { t: tHome } = useTranslation('home');
  const { colors } = useTheme();

  let content = children;
  if (!hasData && isLoading) {
    content = (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brand[500]} />
      </View>
    );
  } else if (!hasData && error) {
    content = (
      <EmptyState
        icon={IconAlertCircle}
        title={tHome('loadError')}
        message={translateError(error)}
        action={{ label: t('actions.retry'), onPress: onRetry }}
      />
    );
  }

  return (
    <Screen scroll edges={['top', 'left', 'right']} style={styles.content}>
      <HomeHeader title={title} />
      {content}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 22 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
});
