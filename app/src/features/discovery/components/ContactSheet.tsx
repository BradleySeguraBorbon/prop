import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconChevronRight, Sheet, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { openContactChannel, type ContactChannel } from '../contact';

type ContactSheetProps = {
  visible: boolean;
  ownerName: string;
  channels: ContactChannel[];
  onClose: () => void;
};

// Modal "Contactar propietario": lista los canales que el dueño tiene disponibles
export function ContactSheet({ visible, ownerName, channels, onClose }: ContactSheetProps) {
  const { t } = useTranslation('discovery');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [failed, setFailed] = useState(false);

  async function open(channel: ContactChannel) {
    setFailed(!(await openContactChannel(channel)));
  }

  function close() {
    setFailed(false);
    onClose();
  }

  return (
    <Sheet visible={visible} title={t('contact.title')} onClose={close}>
      <View style={styles.body}>
        <Text variant="body" color={colors.text.secondary}>
          {channels.length > 0 ? t('contact.message', { name: ownerName }) : t('contact.empty')}
        </Text>
        {channels.map((channel) => (
          <Pressable
            key={channel.key}
            accessibilityRole="button"
            onPress={() => open(channel)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.icon}>
              <channel.icon size={22} color={colors.brand[600]} />
            </View>
            <View style={styles.text}>
              <Text variant="bodyLarge" weight="medium">
                {t(`contact.channels.${channel.key}`)}
              </Text>
              <Text variant="bodySmall" color={colors.text.secondary} numberOfLines={1}>
                {channel.value}
              </Text>
            </View>
            <IconChevronRight size={20} color={colors.text.mutedIcon} />
          </Pressable>
        ))}
        {failed ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {t('contact.openError')}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    body: { gap: 12, paddingTop: 4 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    icon: {
      width: 40,
      height: 40,
      borderRadius: radii.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand[50],
    },
    text: { flex: 1, gap: 2 },
    pressed: { opacity: 0.8 },
  });
