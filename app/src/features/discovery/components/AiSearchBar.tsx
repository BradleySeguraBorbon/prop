import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { IconArrowRight, TextField, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { useAiSearch } from '../hooks/useAiSearch';
import type { SearchFilters } from '../search';

type AiSearchBarProps = {
  onResult: (filters: SearchFilters) => void;
};

// Barra de búsqueda con IA: el texto libre se convierte en filtros y reemplaza a los actuales.
// Siempre visible arriba de los filtros (QA-18); quien la usa la vuelve a montar para vaciarla
export function AiSearchBar({ onResult }: AiSearchBarProps) {
  const { t } = useTranslation('discovery');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [text, setText] = useState('');
  const { search, isSearching, error, placeNotFound } = useAiSearch(onResult);
  const canSubmit = text.trim().length >= 2 && !isSearching;

  function submit() {
    if (canSubmit) search(text.trim());
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.field}>
          <TextField
            hideLabel
            label={t('ai.label')}
            placeholder={t('ai.placeholder')}
            value={text}
            onChangeText={setText}
            maxLength={300}
            returnKeyType="search"
            onSubmitEditing={submit}
            editable={!isSearching}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ai.submit')}
          accessibilityState={{ disabled: !canSubmit, busy: isSearching }}
          disabled={!canSubmit}
          onPress={submit}
          style={({ pressed }) => [styles.submit, !canSubmit && styles.disabled, pressed && styles.pressed]}
        >
          {isSearching ? (
            <ActivityIndicator color={colors.text.onBrand} />
          ) : (
            <IconArrowRight size={20} color={colors.text.onBrand} />
          )}
        </Pressable>
      </View>
      {error ? (
        <Text variant="bodySmall" color={colors.semantic.danger.solid}>
          {error}
        </Text>
      ) : placeNotFound ? (
        <Text variant="bodySmall" color={colors.text.secondary}>
          {t('ai.placeNotFound')}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 6 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    field: { flex: 1 },
    submit: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.control,
      backgroundColor: colors.brand[500],
    },
    disabled: { opacity: 0.5 },
    pressed: { opacity: 0.85 },
  });
