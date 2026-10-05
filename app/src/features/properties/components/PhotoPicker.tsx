import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { IconCamera, IconCameraPlus, IconPlus, IconX, Text } from '@/components/ui';
import { pickPhotos } from '@/lib/photos';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { MAX_PHOTOS, type FormPhoto } from '../schemas';
import { PropertyImage } from './PropertyImage';

type PhotoPickerProps = {
  value: FormPhoto[];
  onChange: (photos: FormPhoto[]) => void;
};

let nextKey = 0;
const newPhoto = (uri: string): FormPhoto => ({ key: `new-${nextKey++}`, uri });

/**
 * Foto principal grande y miniaturas debajo. La principal es la primera:
 * tocar una miniatura la pasa al frente, y la X la quita.
 */
export function PhotoPicker({ value, onChange }: PhotoPickerProps) {
  const { t } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [picking, setPicking] = useState(false);
  const [main, ...rest] = value;
  const remaining = MAX_PHOTOS - value.length;

  async function add(replaceMain: boolean) {
    setPicking(true);
    try {
      const uris = await pickPhotos(replaceMain ? 1 : remaining);
      if (uris.length === 0) return;
      const added = uris.map(newPhoto);
      // "Cambiar foto principal" pone la nueva al frente; la anterior pasa a las miniaturas
      onChange(replaceMain ? [...added, ...value].slice(0, MAX_PHOTOS) : [...value, ...added]);
    } finally {
      setPicking(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
        {t('form.photos')}
      </Text>

      {main ? (
        <View style={styles.main}>
          <PropertyImage url={main.uri} style={StyleSheet.absoluteFill} />
          <Pressable
            accessibilityRole="button"
            disabled={picking || remaining <= 0}
            onPress={() => add(true)}
            style={styles.changeMain}
          >
            <IconCamera size={16} color={colors.brand[500]} />
            <Text variant="caption" weight="medium" color={colors.text.onTint}>
              {t('form.changeMainPhoto')}
            </Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          disabled={picking}
          onPress={() => add(false)}
          style={[styles.main, styles.addMain]}
        >
          {picking ? <ActivityIndicator color={colors.brand[500]} /> : <IconCameraPlus size={30} color={colors.brand[500]} />}
          <Text variant="body" weight="medium" color={colors.brand[500]}>
            {t('form.addMainPhoto')}
          </Text>
        </Pressable>
      )}

      {main ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
          {rest.map((photo, index) => (
            <Pressable
              key={photo.key}
              accessibilityRole="button"
              accessibilityLabel={t('form.makeMainPhoto')}
              onPress={() => onChange([photo, ...value.filter((item) => item.key !== photo.key)])}
              style={styles.thumb}
            >
              <PropertyImage url={photo.uri} thumbnail style={StyleSheet.absoluteFill} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('form.removePhoto', { number: index + 2 })}
                hitSlop={8}
                onPress={() => onChange(value.filter((item) => item.key !== photo.key))}
                style={styles.remove}
              >
                <IconX size={12} color={colors.text.onBrand} />
              </Pressable>
            </Pressable>
          ))}
          {remaining > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('form.addPhotos')}
              disabled={picking}
              onPress={() => add(false)}
              style={[styles.thumb, styles.addThumb]}
            >
              {picking ? <ActivityIndicator color={colors.text.muted} /> : <IconPlus size={20} color={colors.text.muted} />}
            </Pressable>
          ) : null}
          {/* La principal también se puede quitar: la siguiente pasa a su lugar */}
          <Pressable
            accessibilityRole="button"
            onPress={() => onChange(rest)}
            style={[styles.thumb, styles.removeMain]}
          >
            <Text variant="caption" color={colors.text.secondary} style={styles.center}>
              {t('form.removeMainPhoto')}
            </Text>
          </Pressable>
        </ScrollView>
      ) : null}
    </View>
  );
}

const THUMB = 76;

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 10 },
    main: {
      width: '100%',
      aspectRatio: 16 / 9,
      borderRadius: radii.card,
      overflow: 'hidden',
      backgroundColor: colors.imagePlaceholder.cyan100,
    },
    addMain: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: colors.brand[200],
      backgroundColor: colors.brand[50],
    },
    changeMain: {
      position: 'absolute',
      right: 10,
      bottom: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: radii.chip,
      backgroundColor: colors.surface.card,
    },
    thumbs: { gap: 8 },
    thumb: {
      width: THUMB,
      height: THUMB,
      borderRadius: radii.thumbnail,
      overflow: 'hidden',
      backgroundColor: colors.surface.neutralChip,
    },
    addThumb: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: colors.border.default,
      backgroundColor: 'transparent',
    },
    removeMain: { alignItems: 'center', justifyContent: 'center', padding: 6 },
    remove: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 20,
      height: 20,
      borderRadius: radii.circle,
      backgroundColor: colors.overlayOnPhoto,
      alignItems: 'center',
      justifyContent: 'center',
    },
    center: { textAlign: 'center' },
  });
