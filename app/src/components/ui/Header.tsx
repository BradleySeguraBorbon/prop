import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStyles, useTheme, type Theme } from '@/theme';

import { IconArrowLeft } from './icons';
import { Text } from './Text';

type HeaderProps = {
  title: string;
  /** Destino si no hay historial al que volver (ej. se abrió por enlace) */
  fallbackHref?: Parameters<typeof router.replace>[0];
  /** Sin volver, ej. en una pestaña */
  showBack?: boolean;
  /** Acción a la derecha, ej. "Guardar" o el engranaje de Ajustes */
  right?: ReactNode;
};

// Encabezado de pantalla de nivel 2/3: volver + título centrado + acción opcional
export function Header({ title, fallbackHref, showBack = true, right }: HeaderProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else if (fallbackHref) {
      router.replace(fallbackHref);
    }
  }

  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        {showBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('actions.back')} hitSlop={12} onPress={goBack}>
            <IconArrowLeft size={24} color={colors.text.primary} />
          </Pressable>
        ) : null}
      </View>
      {/* Si no cabe, se achica un poco antes de cortarse */}
      <Text variant="h2" style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {title}
      </Text>
      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.default,
    },
    title: { flex: 1, textAlign: 'center', marginHorizontal: 8 },
    // Ambos lados con el mismo ancho mínimo (el del botón de volver), para que el título quede
    // centrado; una acción más larga (ej. "Marcar leídas") ensancha su lado en vez de partirse.
    // Antes era 84: le quitaba espacio al título aunque no hubiera acción y lo cortaba (QA-19)
    side: { minWidth: 36, flexShrink: 0, alignItems: 'flex-start' },
    sideRight: { alignItems: 'flex-end' },
  });
