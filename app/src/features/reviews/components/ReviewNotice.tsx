import type { ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

type ReviewNoticeProps = {
  icon: ComponentType<{ size?: number; color?: string }>;
  message: string;
};

/**
 * Recuadro neutro en lugar de una reseña (estilo lockedFeatureCard del mockup):
 * la de la otra parte aún oculta, o una que ya no llegará porque venció el plazo.
 */
export function ReviewNotice({ icon: Icon, message }: ReviewNoticeProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.box}>
      <Icon size={18} color={colors.text.muted} />
      <Text variant="caption" color={colors.text.secondary} style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    box: {
      alignItems: 'center',
      gap: 8,
      padding: 16,
      borderRadius: radii.card,
      backgroundColor: colors.surface.neutralChip,
    },
    message: { textAlign: 'center' },
  });
