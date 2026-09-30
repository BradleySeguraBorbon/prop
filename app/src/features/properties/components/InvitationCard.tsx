import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Badge, Button, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Invitation } from '../types';
import { PropertyThumb } from './PropertyThumb';

type InvitationCardProps = {
  invitation: Invitation;
  /** Esta invitación se está respondiendo */
  busy: boolean;
  /** Otra respuesta en curso: se bloquean los botones */
  disabled: boolean;
  onAccept: () => void;
  onReject: () => void;
};

// Invitación pendiente del gestor: propiedad, quién invita, subrol y respuesta
export function InvitationCard({ invitation, busy, disabled, onAccept, onReject }: InvitationCardProps) {
  const { t } = useTranslation();
  const { t: tProperties } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { property, ownerName, role, canRespond } = invitation;

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <PropertyThumb url={property.photoUrl} size={52} />
        <View style={styles.text}>
          <Text variant="bodyLarge" weight="semibold" numberOfLines={1}>
            {property.title}
          </Text>
          <Text variant="bodySmall" color={colors.text.secondary} numberOfLines={1}>
            {tProperties('invitations.from', { name: ownerName })}
          </Text>
        </View>
        <Badge label={t(`managerRoles.${role}`)} tone="neutral" dot={false} />
      </View>

      {canRespond ? (
        <View style={styles.buttons}>
          <Button
            label={tProperties('invitations.reject')}
            variant="secondary"
            disabled={disabled || busy}
            onPress={onReject}
            style={styles.button}
          />
          <Button
            label={tProperties('invitations.accept')}
            loading={busy}
            disabled={disabled}
            onPress={onAccept}
            style={styles.button}
          />
        </View>
      ) : (
        <Text variant="bodySmall" color={colors.text.secondary}>
          {tProperties('invitations.inactive')}
        </Text>
      )}
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 12,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.border.accent,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.card,
    },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    text: { flex: 1, gap: 2 },
    buttons: { flexDirection: 'row', gap: 10 },
    button: { flex: 1, minHeight: 42 },
  });
