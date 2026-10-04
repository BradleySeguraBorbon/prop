import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { IconArrowLeft } from './icons';
import { Text } from './Text';

type TitleHeaderProps = {
  title: string;
  /** Línea secundaria, ej. "Apartamento centro · María Jiménez" */
  subtitle?: string;
  /** Destino si no hay historial al que volver (ej. se abrió por enlace) */
  fallbackHref?: Parameters<typeof router.replace>[0];
};

/**
 * Encabezado de nivel 3 con título a la izquierda (mockups prop_bitacora y
 * prop_seguimiento_pagos_*): botón de volver cuadrado redondeado, título y subtítulo.
 * Va en el `header` de Screen.
 */
export function TitleHeader({ title, subtitle, fallbackHref = '/' }: TitleHeaderProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref);
  }

  return (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('actions.back')} hitSlop={10} onPress={goBack} style={styles.back}>
        <IconArrowLeft size={16} color={colors.text.onTint} />
      </Pressable>
      <View style={styles.titleBlock}>
        <Text variant="h2" accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color={colors.text.secondary} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: spacing.screenX * 1.5,
      paddingTop: 14,
      paddingBottom: 12,
      backgroundColor: colors.surface.app,
    },
    back: {
      width: 34,
      height: 34,
      borderRadius: radii.thumbnail,
      backgroundColor: colors.surface.card,
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: shadows.chip,
    },
    titleBlock: { flex: 1, gap: 1 },
  });
