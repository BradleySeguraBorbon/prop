import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { IconHeart, IconHeartFilled } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { useSavedProperties } from '../saved';

type SaveButtonProps = {
  propertyId: string;
  /** photo: círculo blanco sobre una foto; tile: cuadro de marca (lista de Guardados) */
  variant?: 'photo' | 'tile';
  size?: number;
};

// Corazón para guardar o quitar una propiedad. Solo lo ve el inquilino.
export function SaveButton({ propertyId, variant = 'photo', size = 18 }: SaveButtonProps) {
  const { t } = useTranslation('discovery');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const saved = useSavedProperties();

  if (!saved.enabled) return null;
  const isSaved = saved.isSaved(propertyId);
  const Icon = isSaved ? IconHeartFilled : IconHeart;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isSaved ? t('saved.remove') : t('saved.add')}
      accessibilityState={{ selected: isSaved }}
      hitSlop={8}
      onPress={() => saved.toggle(propertyId)}
      // El recuadro crece con el ícono
      style={({ pressed }) => [styles.base, styles[variant], { width: size * 1.9, height: size * 1.9 }, pressed && styles.pressed]}
    >
      <Icon size={size} color={colors.brand[500]} />
    </Pressable>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    base: { alignItems: 'center', justifyContent: 'center' },
    photo: { borderRadius: radii.circle, backgroundColor: colors.surface.card, boxShadow: shadows.photoButton },
    tile: { borderRadius: radii.thumbnail, backgroundColor: colors.brand[50] },
    pressed: { opacity: 0.8 },
  });
