import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStyles, useTheme, type Theme } from '@/theme';

import { IconArrowLeft } from './icons';
import { Text } from './Text';

type HeaderProps = {
  title: string;
  /** Destino si no hay historial al que volver (ej. se abrió por enlace) */
  fallbackHref?: Parameters<typeof router.replace>[0];
};

// Encabezado de pantalla de nivel 2/3: volver + título centrado
export function Header({ title, fallbackHref }: HeaderProps) {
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
      <Pressable accessibilityRole="button" accessibilityLabel={t('actions.back')} hitSlop={12} onPress={goBack}>
        <IconArrowLeft size={24} color={colors.text.primary} />
      </Pressable>
      <Text variant="h2" style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.spacer} />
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
    title: { flex: 1, textAlign: 'center' },
    spacer: { width: 24 },
  });
