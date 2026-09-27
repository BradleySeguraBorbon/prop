import { Pressable, StyleSheet, View } from 'react-native';

import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { Text } from './Text';

type Option<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text
              variant="body"
              weight={selected ? 'semibold' : 'medium'}
              color={selected ? colors.text.heading : colors.text.secondary}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      padding: 4,
      gap: 4,
      borderRadius: radii.control,
      backgroundColor: colors.surface.neutralChip,
    },
    segment: {
      flex: 1,
      minHeight: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.chip,
    },
    selected: { backgroundColor: colors.surface.card, boxShadow: shadows.chip },
  });
