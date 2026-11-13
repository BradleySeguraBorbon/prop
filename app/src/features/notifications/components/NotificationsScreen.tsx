import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, Header, IconAlertCircle, IconBell, IconChecks, Screen, Text } from '@/components/ui';
import { useRespondInvitation } from '@/features/properties/hooks/useRespondInvitation';
import { translateError } from '@/lib/errors';
import { useFocusQuery } from '@/lib/useFocusQuery';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { fetchNotifications, markAllNotificationsRead, markNotificationRead, type AppNotification } from '../api';
import { openNotificationTarget } from '../navigation';
import { useUnreadNotifications } from '../UnreadNotificationsProvider';
import { NotificationItem } from './NotificationItem';

/**
 * Pestaña Notificaciones (mockup prop_notificaciones): avisos de los últimos 7 días,
 * agrupados en hoy y esta semana. Tocar uno lo marca como leído y abre su pantalla;
 * las invitaciones a gestionar se responden ahí mismo.
 */
export function NotificationsScreen() {
  const { t } = useTranslation('notifications');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { data, error, isLoading, refetch } = useFocusQuery(fetchNotifications);
  const { refresh: refreshUnread } = useUnreadNotifications();

  function reload() {
    refetch();
    refreshUnread();
  }

  const { respond, pendingId, error: respondError } = useRespondInvitation(reload);
  const hasUnread = !!data?.notifications.some((notification) => !notification.is_read);

  const [marking, setMarking] = useState(false);

  async function markAll() {
    setMarking(true);
    await markAllNotificationsRead().catch(() => undefined);
    setMarking(false);
    reload();
  }

  function open(notification: AppNotification) {
    if (!notification.is_read) {
      markNotificationRead(notification.id)
        .then(reload)
        .catch(() => undefined);
    }
    openNotificationTarget(notification);
  }

  async function answer(notification: AppNotification, status: 'activo' | 'rechazado') {
    if (!notification.related_id) return;
    if (!notification.is_read) await markNotificationRead(notification.id).catch(() => undefined);
    await respond(notification.related_id, status);
  }

  const header = (
    <Header
      title={t('title')}
      showBack={false}
      right={
        hasUnread ? (
          // Chip con ícono, para que se lea como botón (QA-06); se bloquea mientras marca
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            disabled={marking}
            onPress={markAll}
            style={({ pressed }) => [styles.markChip, (pressed || marking) && styles.markChipPressed]}
          >
            {marking ? <ActivityIndicator size="small" color={colors.text.onTint} /> : <IconChecks size={14} color={colors.text.onTint} />}
            <Text variant="caption" weight="medium" color={colors.text.onTint} numberOfLines={1}>
              {t('markAllRead')}
            </Text>
          </Pressable>
        ) : null
      }
    />
  );

  if (!data) {
    return (
      <Screen header={header} edges={['top', 'left', 'right']} flush>
        {isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const { notifications, pendingInvitations, fetchedAt } = data;
  const startOfToday = new Date(fetchedAt);
  startOfToday.setHours(0, 0, 0, 0);
  const groups = [
    { key: 'today', title: t('today'), items: notifications.filter((n) => new Date(n.created_at) >= startOfToday) },
    { key: 'week', title: t('thisWeek'), items: notifications.filter((n) => new Date(n.created_at) < startOfToday) },
  ].filter((group) => group.items.length > 0);

  return (
    <Screen header={header} edges={['top', 'left', 'right']} flush>
      <ScrollView contentContainerStyle={styles.content}>
        {notifications.length === 0 ? (
          <EmptyState icon={IconBell} title={t('empty.title')} message={t('empty.message')} />
        ) : (
          groups.map((group) => (
            <View key={group.key} style={styles.group}>
              <Text variant="caption" weight="semibold" color={colors.text.secondary} accessibilityRole="header">
                {group.title}
              </Text>
              {group.items.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  now={fetchedAt}
                  onPress={() => open(notification)}
                  invitation={
                    notification.code === 'manager.invited' &&
                    notification.related_id &&
                    pendingInvitations.has(notification.related_id)
                      ? {
                          onAccept: () => answer(notification, 'activo'),
                          onReject: () => answer(notification, 'rechazado'),
                          isResponding: pendingId === notification.related_id,
                        }
                      : undefined
                  }
                />
              ))}
            </View>
          ))
        )}

        {respondError ? (
          <Text variant="bodySmall" color={colors.semantic.danger.solid}>
            {respondError}
          </Text>
        ) : null}

        <Text variant="caption" color={colors.text.muted} style={styles.retention}>
          {t('retention')}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    markChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: radii.pill,
      backgroundColor: colors.brand[50],
    },
    markChipPressed: { opacity: 0.7 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
    content: { padding: spacing.screenX, gap: 18 },
    group: { gap: 8 },
    retention: { textAlign: 'center', paddingHorizontal: 12 },
  });
