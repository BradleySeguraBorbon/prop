import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { PropertyImage } from '@/features/properties/components/PropertyImage';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { RecommendedProperty } from '../api';

/** Ancho fijo de la tarjeta: el carrusel lo usa para detenerse en cada una */
export const PROPERTY_CARD_WIDTH = 180;

// Tarjeta compacta de "Recomendados para ti": foto, título y precio mensual. Abre el detalle público.
export function PropertyCard({ property }: { property: RecommendedProperty }) {
  const { t } = useTranslation('home');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/properties/[id]', params: { id: property.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {property.photoUrl ? (
        <PropertyImage url={property.photoUrl} thumbnail style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.placeholder]} />
      )}
      <View style={styles.body}>
        {/* Carrusel de ancho fijo: hasta dos líneas */}
        <Text variant="body" weight="medium" numberOfLines={2}>
          {property.title}
        </Text>
        <Text variant="bodySmall" color={colors.text.secondary}>
          {t('seeker.perMonth', { price: format.currency(property.monthly_price) })}
        </Text>
      </View>
    </Pressable>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      width: PROPERTY_CARD_WIDTH,
      borderRadius: radii.control,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
      overflow: 'hidden',
    },
    photo: { height: 100, width: '100%' },
    placeholder: { backgroundColor: colors.imagePlaceholder.cyan200 },
    body: { padding: 10, gap: 4 },
    pressed: { opacity: 0.85 },
  });
