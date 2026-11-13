import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconBriefcase, IconCircle, IconCircleCheck, IconTool, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { MANAGER_ROLES, type ManagerRole } from '../api';

const ROLE_ICONS = { mantenimiento: IconTool, coadministrador: IconBriefcase } as const;

type RoleOptionsProps = {
  value: ManagerRole;
  onChange: (role: ManagerRole) => void;
};

// Subrol del gestor en tarjetas de opción única, con lo que permite cada uno
export function RoleOptions({ value, onChange }: RoleOptionsProps) {
  const { t } = useTranslation();
  const { t: tManagers } = useTranslation('managers');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container} accessibilityRole="radiogroup" accessibilityLabel={tManagers('role')}>
      <Text variant="bodySmall" color={colors.text.secondary}>
        {tManagers('role')}
      </Text>
      {MANAGER_ROLES.map((role) => {
        const selected = role === value;
        const Icon = ROLE_ICONS[role];
        const Check = selected ? IconCircleCheck : IconCircle;
        return (
          <Pressable
            key={role}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(role)}
            style={[styles.option, selected && styles.selected]}
          >
            <View style={styles.header}>
              <Icon size={18} color={selected ? colors.text.onTint : colors.text.secondary} />
              <Text variant="body" weight="semibold" color={selected ? colors.text.onTint : colors.text.primary} style={styles.flex}>
                {t(`managerRoles.${role}`)}
              </Text>
              <Check size={20} color={selected ? colors.brand[500] : colors.text.mutedIcon} />
            </View>
            <Text variant="bodySmall" color={colors.text.secondary}>
              {tManagers(`roleDescriptions.${role}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 8 },
    option: {
      gap: 4,
      padding: 12,
      borderRadius: radii.control,
      borderWidth: 1,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    selected: { borderColor: colors.brand[500], backgroundColor: colors.brand[50] },
    header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    flex: { flex: 1 },
  });
