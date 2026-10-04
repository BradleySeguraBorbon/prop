import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { IconHome, Text } from '@/components/ui';
import { PropertyImage } from '@/features/properties/components/PropertyImage';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { SearchResult } from '../api';
import { SaveButton } from './SaveButton';

/** Datos de la tarjeta: sirven tanto un resultado de búsqueda como una propiedad guardada */
export type ResultCardData = Pick<SearchResult, 'id' | 'title' | 'type' | 'capacity' | 'monthly_price'> & {
  locality: string | null;
  photo_url: string | null;
};

type SearchResultCardProps = {
  result: ResultCardData;
  /** list: tarjeta del listado; floating: tarjeta sobre el mapa; saved: lista de Guardados, con el corazón a la derecha */
  variant?: 'list' | 'floating' | 'saved';
  style?: ViewStyle;
};

// Resultado de búsqueda (mockups prop_busqueda y prop_busqueda_mapa). Abre el detalle público.
export function SearchResultCard({ result, variant = 'list', style }: SearchResultCardProps) {
  const { t } = useTranslation('discovery');
  const { t: tProperties } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const floating = variant === 'floating';

  const title = !floating && result.locality ? `${result.title}, ${result.locality}` : result.title;
  const details = [tProperties('form.people', { count: result.capacity }), tProperties(`types.${result.type}`)].join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/properties/[id]', params: { id: result.id } })}
      style={({ pressed }) => [styles.card, floating && styles.floating, pressed && styles.pressed, style]}
    >
      <View>
        {result.photo_url ? (
          <PropertyImage url={result.photo_url} thumbnail style={[styles.photo, floating && styles.photoSmall]} />
        ) : (
          <View style={[styles.photo, floating && styles.photoSmall, styles.placeholder]}>
            <IconHome size={24} color={colors.brand[500]} />
          </View>
        )}
        {variant === 'list' ? (
          <View style={styles.save}>
            <SaveButton propertyId={result.id} size={14} />
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        {/* En la lista se lee completo; sobre el mapa (carrusel de alto fijo), hasta dos líneas */}
        <Text variant={floating ? 'body' : 'bodyLarge'} weight="semibold" numberOfLines={floating ? 2 : undefined}>
          {title}
        </Text>
        <Text variant="bodySmall" color={colors.text.secondary} numberOfLines={floating ? 1 : undefined}>
          {details}
        </Text>
        <Text variant={floating ? 'body' : 'bodyLarge'} weight="semibold" color={colors.brand[700]} style={styles.price}>
          {t('search.perMonth', { price: format.currency(result.monthly_price) })}
        </Text>
      </View>
      {variant === 'saved' ? <SaveButton propertyId={result.id} variant="tile" size={16} /> : null}
    </Pressable>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      gap: 12,
      padding: 10,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    floating: { borderWidth: 0, boxShadow: shadows.floatingBar },
    photo: { width: 80, height: 80, borderRadius: radii.thumbnail },
    photoSmall: { width: 66, height: 66 },
    placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand[50] },
    body: { flex: 1, minWidth: 0, gap: 3, justifyContent: 'center' },
    price: { marginTop: 3 },
    save: { position: 'absolute', top: 4, right: 4 },
    pressed: { opacity: 0.85 },
  });
