import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconCheck, Sheet, Text } from '@/components/ui';
import { LANGUAGE_PREFERENCES, type LanguagePreference } from '@/lib/i18n/language';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

type LanguageSheetProps = {
  visible: boolean;
  value: LanguagePreference;
  onChange: (preference: LanguagePreference) => void;
  onClose: () => void;
};

/** Idioma de la app: el del teléfono, español o inglés. Se guarda en el dispositivo */
export function LanguageSheet({ visible, value, onChange, onClose }: LanguageSheetProps) {
  const { t } = useTranslation('profile');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <Sheet visible={visible} title={t('settings.language')} onClose={onClose}>
      <View style={styles.list}>
        {LANGUAGE_PREFERENCES.map((preference) => {
          const selected = preference === value;
          return (
            <Pressable
              key={preference}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(preference)}
              style={[styles.option, selected && styles.selected]}
            >
              <Text variant="body" weight={selected ? 'semibold' : 'regular'} style={styles.label}>
                {t(`settings.languages.${preference}`)}
              </Text>
              {selected ? <IconCheck size={18} color={colors.brand[500]} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    list: { gap: 8, paddingBottom: 8 },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    selected: { borderColor: colors.brand[500], backgroundColor: colors.brand[50] },
    label: { flex: 1 },
  });
