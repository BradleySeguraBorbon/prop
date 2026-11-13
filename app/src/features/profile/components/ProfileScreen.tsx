import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  Avatar,
  Badge,
  Header,
  IconLogout,
  IconMail,
  IconPhone,
  IconSettings,
  Screen,
  Text,
} from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useSignOut } from '@/features/auth/hooks/useSignOut';
import { useFormatters } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { ProfileStat } from '../api';
import { useProfileStats } from '../hooks/useProfileStats';
import { MenuGroup, MenuRow } from './MenuRow';

/**
 * Pestaña Perfil (mockup prop_perfil): foto, nombre y rol, métricas según el rol,
 * contacto y menú de cuenta (sin las filas repetidas del mockup: Editar perfil ya está bajo
 * el nombre y Notificaciones es una pestaña). Es una pestaña: sin volver, con Ajustes a la derecha.
 */
export function ProfileScreen() {
  const { t } = useTranslation('profile');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const { session, profile } = useAuth();
  const { signOut, isSigningOut } = useSignOut();
  const stats = useProfileStats(profile);
  const statItems: { key: ProfileStat['key']; value: number | null }[] =
    stats.data ?? (profile ? STAT_KEYS[profile.role].map((key) => ({ key, value: null })) : []);

  const header = (
    <Header
      title={t('profile.title')}
      showBack={false}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.settings')}
          hitSlop={12}
          onPress={() => router.push('/settings')}
        >
          <IconSettings size={22} color={colors.text.primary} />
        </Pressable>
      }
    />
  );

  if (!profile) return <Screen header={header} edges={['top', 'left', 'right']}>{null}</Screen>;

  return (
    <Screen scroll header={header} edges={['top', 'left', 'right']} style={styles.content}>
      <View style={styles.identity}>
        <Avatar name={profile.name} lastName={profile.last_name} photoUrl={profile.profile_photo} size={76} />
        <Text variant="h2">{`${profile.name} ${profile.last_name}`}</Text>
        <Badge label={tCommon(`roles.${profile.role}`)} tone="info" dot={false} />
        <Text variant="caption" color={colors.text.secondary}>
          {t('profile.memberSince', { date: format.month(profile.created_at.slice(0, 7)) })}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/profile/edit')}
          style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
        >
          <Text variant="body" weight="medium" color={colors.brand[500]}>
            {t('profile.edit')}
          </Text>
        </Pressable>
      </View>

      {/* Mientras cargan, las mismas casillas con un guion: así el menú no se mueve al llegar los
          números y nadie toca otra opción por error (QA-30) */}
      {statItems.length > 0 ? (
        <View style={styles.stats}>
          {statItems.map((stat) => (
            <View key={stat.key} style={styles.stat}>
              <Text variant="h2" color={stat.value === null ? colors.text.muted : colors.text.onTint}>
                {stat.value ?? '–'}
              </Text>
              <Text variant="caption" color={colors.text.secondary} style={styles.statLabel}>
                {t(`profile.stats.${stat.key}`)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <MenuGroup title={t('profile.contact')}>
        <ContactRow icon={IconMail} label={t('profile.email')} value={session?.user.email ?? ''} />
        <ContactRow
          icon={IconPhone}
          label={t('profile.phone')}
          value={profile.phone ? formatPhone(profile.phone) : t('profile.noPhone')}
        />
      </MenuGroup>

      <MenuGroup>
        <MenuRow icon={IconSettings} label={t('profile.settings')} onPress={() => router.push('/settings')} />
        <MenuRow icon={IconLogout} label={t('profile.signOut')} danger loading={isSigningOut} onPress={signOut} />
      </MenuGroup>
    </Screen>
  );
}

/** Métricas de cada rol, en el orden de fetchProfileStats: se muestran vacías mientras cargan */
const STAT_KEYS = {
  propietario: ['properties', 'activeContracts'],
  gestor: ['assignedProperties', 'openTickets'],
  inquilino: ['activeContract', 'pastContracts'],
} as const;

function ContactRow({ icon: Icon, label, value }: { icon: typeof IconMail; label: string; value: string }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.contactRow}>
      <Icon size={18} color={colors.text.onTint} />
      <View style={styles.contactText}>
        <Text variant="caption" color={colors.text.secondary}>
          {label}
        </Text>
        <Text variant="body" numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    content: { gap: 18 },
    identity: { alignItems: 'center', gap: 6, paddingTop: 4 },
    // Botón chico y centrado, como en el mockup (no el Button de ancho completo)
    editButton: {
      marginTop: 8,
      paddingVertical: 8,
      paddingHorizontal: 18,
      borderRadius: radii.thumbnail,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    pressed: { opacity: 0.85 },
    stats: { flexDirection: 'row', gap: 10 },
    stat: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
      paddingVertical: 12,
      borderRadius: radii.card,
      backgroundColor: colors.brand[50],
    },
    statLabel: { textAlign: 'center' },
    contactRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.default,
    },
    contactText: { flex: 1, gap: 1 },
  });
