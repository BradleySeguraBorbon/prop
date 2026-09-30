import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Badge, IconBriefcase, IconInbox, IconTool, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Assignment } from '../api';

type ManagerCardProps = {
  assignment: Assignment;
  onEdit: () => void;
};

// Gestor de la propiedad: nombre, correo, estado, subrol y si recibe los tickets nuevos
export function ManagerCard({ assignment, onEdit }: ManagerCardProps) {
  const { t } = useTranslation();
  const { t: tManagers } = useTranslation('managers');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const isPending = assignment.status === 'pendiente';
  const RoleIcon = assignment.role_id === 'coadministrador' ? IconBriefcase : IconTool;
  const name = assignment.manager ? `${assignment.manager.name} ${assignment.manager.last_name}` : '';

  return (
    <View style={[styles.card, isPending && styles.pending]}>
      <View style={styles.row}>
        {assignment.manager ? (
          <Avatar
            name={assignment.manager.name}
            lastName={assignment.manager.last_name}
            size={40}
            tone={isPending ? 'muted' : 'tint'}
          />
        ) : null}
        <View style={styles.flex}>
          <Text variant="body" weight="semibold" numberOfLines={1}>
            {name}
          </Text>
          {assignment.email ? (
            <Text variant="caption" color={colors.text.muted} numberOfLines={1}>
              {assignment.email}
            </Text>
          ) : null}
        </View>
        <Badge label={tManagers(`status.${assignment.status}`)} tone={isPending ? 'warning' : 'success'} />
      </View>

      <View style={styles.row}>
        <View style={[styles.row, styles.flex, styles.wrap]}>
          <View style={styles.tag}>
            <RoleIcon size={13} color={colors.text.secondary} />
            <Text variant="micro" color={colors.text.secondary}>
              {t(`managerRoles.${assignment.role_id}`)}
            </Text>
          </View>
          {assignment.is_default && !isPending ? (
            <View style={[styles.tag, styles.infoTag]}>
              <IconInbox size={13} color={colors.text.onTint} />
              <Text variant="micro" color={colors.text.onTint}>
                {tManagers('receivesTickets')}
              </Text>
            </View>
          ) : null}
        </View>
        {isPending ? (
          <Text variant="micro" color={colors.text.muted}>
            {tManagers('invitedOn', { date: format.shortDate(new Date(assignment.created_at)) })}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('actions.edit')} ${name}`}
          onPress={onEdit}
          style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
        >
          <Text variant="caption" color={colors.text.onTint}>
            {t('actions.edit')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    card: {
      gap: 10,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    pending: { borderStyle: 'dashed', borderColor: colors.border.accent },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    wrap: { flexWrap: 'wrap' },
    flex: { flex: 1 },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 4,
      paddingHorizontal: 9,
      borderRadius: radii.pill,
      backgroundColor: colors.surface.neutralChip,
    },
    infoTag: { backgroundColor: colors.brand[50] },
    edit: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: radii.chip,
      backgroundColor: colors.surface.app,
      boxShadow: shadows.chip,
    },
    pressed: { opacity: 0.8 },
  });
