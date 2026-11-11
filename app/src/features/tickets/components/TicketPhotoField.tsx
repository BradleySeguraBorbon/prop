import { Image } from 'expo-image';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { IconPlus, IconX, Text } from '@/components/ui';
import { pickPhotos, takePhoto } from '@/lib/photos';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { TicketPhoto } from '../api';

type TicketPhotoFieldProps = {
  /** Fotos nuevas: uris locales ya comprimidas, que se suben al guardar */
  value: string[];
  onChange: (uris: string[]) => void;
  /** Máximo de fotos, contando las que ya están guardadas */
  max: number;
  /** Ya guardadas (al editar): se ven, pero no se quitan, porque los adjuntos no se borran */
  saved?: TicketPhoto[];
  /** Texto junto a la etiqueta: "hasta 5" u "opcional" */
  hint: string;
};

// Fotos de un ticket o de un avance (mockups prop_modal_*_ticket): miniaturas y un "+"
export function TicketPhotoField({ value, onChange, max, saved = [], hint }: TicketPhotoFieldProps) {
  const { t } = useTranslation('tickets');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [picking, setPicking] = useState(false);
  const remaining = max - saved.length - value.length;

  async function addFrom(source: 'camera' | 'gallery') {
    setPicking(true);
    try {
      if (source === 'gallery') {
        const uris = await pickPhotos(remaining);
        if (uris.length > 0) onChange([...value, ...uris]);
        return;
      }
      const uri = await takePhoto();
      if (uri === 'denied') {
        Alert.alert(tCommon('photos.cameraDeniedTitle'), tCommon('photos.cameraDenied'), [
          { text: tCommon('actions.cancel'), style: 'cancel' },
          { text: tCommon('photos.openSettings'), onPress: () => Linking.openSettings() },
        ]);
      } else if (uri) {
        onChange([...value, uri]);
      }
    } finally {
      setPicking(false);
    }
  }

  // Cámara o galería, con el diálogo del sistema
  function add() {
    Alert.alert(tCommon('photos.addTitle'), undefined, [
      { text: tCommon('actions.cancel'), style: 'cancel' },
      { text: tCommon('photos.gallery'), onPress: () => addFrom('gallery') },
      { text: tCommon('photos.camera'), onPress: () => addFrom('camera') },
    ]);
  }

  return (
    <View style={styles.container}>
      <Text variant="bodySmall" weight="medium" color={colors.text.secondary}>
        {t('form.photos')}
        <Text variant="bodySmall" color={colors.text.mutedIcon}>
          {` · ${hint}`}
        </Text>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {saved.map((photo) => (
          <View key={photo.id} style={styles.thumb}>
            {photo.url ? <Image source={photo.url} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
          </View>
        ))}
        {value.map((uri, index) => (
          <View key={uri} style={styles.thumb}>
            <Image source={uri} style={StyleSheet.absoluteFill} contentFit="cover" />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('form.removePhoto', { number: saved.length + index + 1 })}
              hitSlop={8}
              onPress={() => onChange(value.filter((item) => item !== uri))}
              style={styles.remove}
            >
              <IconX size={12} color={colors.text.onBrand} />
            </Pressable>
          </View>
        ))}
        {remaining > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('form.addPhotos')}
            disabled={picking}
            onPress={add}
            style={[styles.thumb, styles.add]}
          >
            {picking ? <ActivityIndicator color={colors.brand[500]} /> : <IconPlus size={18} color={colors.brand[500]} />}
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 8 },
    row: { gap: 8 },
    thumb: {
      width: 64,
      height: 56,
      borderRadius: radii.thumbnail,
      overflow: 'hidden',
      backgroundColor: colors.imagePlaceholder.cyan100,
    },
    add: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.border.accent,
      backgroundColor: colors.surface.card,
    },
    remove: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 20,
      height: 20,
      borderRadius: radii.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.overlayOnPhoto,
    },
  });
