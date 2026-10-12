import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Button,
  IconBell,
  IconCash,
  IconFileText,
  IconMessage2,
  IconStar,
  IconTool,
  IconUserPlus,
  Text,
} from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { AppNotification } from '../api';
import { useNotificationText } from '../hooks/useNotificationText';

const TYPE_ICON = {
  ticket: IconTool,
  pago: IconCash,
  contrato: IconFileText,
  gestor: IconUserPlus,
  reseña: IconStar,
  sistema: IconBell,
} as const;

type NotificationItemProps = {
  notification: AppNotification;
  /** Hora de la consulta, para "hace cuánto" */
  now: number;
  onPress: () => void;
  /** Solo en una invitación que sigue pendiente: Aceptar y Rechazar en la tarjeta */
  invitation?: { onAccept: () => void; onReject: () => void; isResponding: boolean };
};

/**
 * Una notificación (mockup prop_notificaciones): ícono por tipo, título, cuerpo,
 * hace cuánto y un punto mientras no se ha leído.
 */
export function NotificationItem({ notification, now, onPress, invitation }: NotificationItemProps) {
  const { t } = useTranslation('notifications');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const text = useNotificationText();
  const { title, body } = text(notification);
  const timeAgo = formatTimeAgo(t, notification.created_at, now);
  const Icon = notification.code === 'ticket.updated' ? IconMessage2 : TYPE_ICON[notification.type];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <View style={styles.icon}>
          <Icon size={18} color={colors.text.onTint} />
        </View>
        <View style={styles.text}>
          <Text variant="bodySmall" weight="semibold">
            {title}
          </Text>
          {body ? (
            <Text variant="caption" color={colors.text.secondary} numberOfLines={3}>
              {body}
            </Text>
          ) : null}
          <Text variant="micro" color={colors.text.muted}>
            {timeAgo}
          </Text>
        </View>
        {notification.is_read ? null : <View style={styles.dot} />}
      </View>

      {invitation ? (
        <View style={styles.actions}>
          <Button
            label={t('reject')}
            variant="secondary"
            disabled={invitation.isResponding}
            onPress={invitation.onReject}
            style={styles.action}
          />
          <Button label={t('accept')} loading={invitation.isResponding} onPress={invitation.onAccept} style={styles.action} />
        </View>
      ) : null}
    </Pressable>
  );
}

/** "Hace 2 horas", "Ayer"… con plurales de i18n (Intl.RelativeTimeFormat no es confiable en Hermes) */
function formatTimeAgo(t: TFunction<'notifications'>, createdAt: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));

  if (minutes < 1) return t('ago.now');
  if (minutes < 60) return t('ago.minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('ago.hours', { count: hours });
  return t('ago.days', { count: Math.floor(hours / 24) });
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 10,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    pressed: { opacity: 0.85 },
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    icon: {
      width: 34,
      height: 34,
      borderRadius: radii.thumbnail,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand[50],
    },
    text: { flex: 1, gap: 3 },
    dot: { width: 8, height: 8, marginTop: 4, borderRadius: radii.circle, backgroundColor: colors.brand[500] },
    actions: { flexDirection: 'row', gap: 8 },
    action: { flex: 1 },
  });
