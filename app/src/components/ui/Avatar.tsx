import { StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type AvatarProps = {
  name: string;
  lastName?: string | null;
  size?: number;
};

// Círculo de marca con las iniciales (mientras no haya foto de perfil)
export function Avatar({ name, lastName, size = 44 }: AvatarProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const initials = `${name.trim().charAt(0)}${lastName?.trim().charAt(0) ?? ''}`.toUpperCase();

  return (
    <View style={[styles.circle, { width: size, height: size }]} accessibilityElementsHidden>
      <Text variant="bodyLarge" weight="semibold" color={colors.text.onBrand}>
        {initials}
      </Text>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    circle: {
      borderRadius: radii.circle,
      backgroundColor: colors.brand[500],
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
