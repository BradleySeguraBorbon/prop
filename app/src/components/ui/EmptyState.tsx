import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Button } from './Button';
import { Text } from './Text';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

type EmptyStateProps = {
  icon: IconComponent;
  title: string;
  message?: string;
  /** Acción opcional, ej. reintentar tras un error */
  action?: { label: string; onPress: () => void };
};

// Mensaje centrado para listas vacías, errores de carga o pantallas por construir
export function EmptyState({ icon: Icon, title, message, action }: EmptyStateProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <Icon size={28} color={colors.text.onTint} />
      </View>
      <Text variant="h2" style={styles.center}>
        {title}
      </Text>
      {message ? (
        <Text variant="body" color={colors.text.secondary} style={styles.center}>
          {message}
        </Text>
      ) : null}
      {action ? <Button label={action.label} variant="secondary" onPress={action.onPress} style={styles.action} /> : null}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 32 },
    icon: {
      width: 60,
      height: 60,
      borderRadius: radii.control,
      backgroundColor: colors.brand[50],
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    center: { textAlign: 'center', maxWidth: 300 },
    action: { alignSelf: 'stretch', marginTop: 8 },
  });
