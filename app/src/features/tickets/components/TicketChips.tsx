import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Avatar, Badge, IconCash, IconDots, IconFlag, IconTool, IconUser, IconUsers, Text, type BadgeTone } from '@/components/ui';
import { radii, useTheme } from '@/theme';
import type { Enums } from '@/types/database';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

const STATUS_TONE: Record<Enums<'ticket_status'>, BadgeTone> = {
  abierto: 'warning',
  en_progreso: 'info',
  resuelto: 'success',
};

const PRIORITY_PALETTE = { alta: 'high', media: 'medium', baja: 'low' } as const;

export const CATEGORY_ICON: Record<Enums<'ticket_category'>, IconComponent> = {
  mantenimiento: IconTool,
  convivencia: IconUsers,
  pago: IconCash,
  otro: IconDots,
};

// Prioridad con su escala propia (tokens priority), nunca mezclada con la de estado
export function PriorityPill({ priority }: { priority: Enums<'ticket_priority'> }) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const palette = colors.priority[PRIORITY_PALETTE[priority]];

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <IconFlag size={11} color={palette.text} />
      <Text variant="micro" weight="medium" color={palette.text} numberOfLines={1}>
        {t(`priority.${priority}`)}
      </Text>
    </View>
  );
}

export function CategoryChip({ category }: { category: Enums<'ticket_category'> }) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const Icon = CATEGORY_ICON[category];

  return (
    <View style={[styles.pill, { backgroundColor: colors.surface.neutralChip }]}>
      <Icon size={12} color={colors.text.secondary} />
      <Text variant="micro" color={colors.text.secondary} numberOfLines={1}>
        {t(`category.${category}`)}
      </Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: Enums<'ticket_status'> }) {
  const { t } = useTranslation();
  return <Badge label={t(`tickets.status.${status}`)} tone={STATUS_TONE[status]} />;
}

type AssigneeInlineProps = {
  assignee: { name: string; last_name: string } | null;
  assigneeId: string | null;
  /** El inquilino ve "Aún sin asignar" en lugar de "Sin responsable" */
  isTenant: boolean;
  /** micro en la tarjeta de la lista; body en el detalle */
  size?: 'small' | 'regular';
};

// Responsable con su avatar, o un círculo apagado si no hay
export function AssigneeInline({ assignee, assigneeId, isTenant, size = 'small' }: AssigneeInlineProps) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const variant = size === 'small' ? 'micro' : 'body';
  const avatar = size === 'small' ? 20 : 24;

  return (
    <View style={styles.assignee}>
      {assignee ? (
        <>
          <Avatar name={assignee.name} lastName={assignee.last_name} size={avatar} tone="tint" />
          <Text
            variant={variant}
            weight={size === 'small' ? 'regular' : 'medium'}
            color={size === 'small' ? colors.text.secondary : undefined}
            numberOfLines={1}
            style={styles.shrink}
          >
            {`${assignee.name} ${assignee.last_name}`}
          </Text>
        </>
      ) : (
        <>
          <View style={[styles.emptyAvatar, { width: avatar, height: avatar, backgroundColor: colors.surface.neutralChip }]}>
            <IconUser size={avatar * 0.6} color={colors.text.muted} />
          </View>
          <Text variant={variant} color={colors.text.muted} numberOfLines={1} style={styles.shrink}>
            {/* Con responsable que RLS no deja leer (ej. un gestor que ya no está) */}
            {assigneeId ? t('card.assigned') : isTenant ? t('card.notAssignedYet') : t('card.noAssignee')}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  assignee: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyAvatar: { borderRadius: radii.circle, alignItems: 'center', justifyContent: 'center' },
  shrink: { flexShrink: 1 },
});
