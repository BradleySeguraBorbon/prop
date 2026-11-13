import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { fontSizes, fonts, useTheme } from '@/theme';

type Variant = keyof typeof fontSizes;
type Weight = 'regular' | 'medium' | 'semibold';

export type TextProps = RNTextProps & {
  variant?: Variant;
  weight?: Weight;
  /** Color explícito; por defecto, el del tema según la variante */
  color?: string;
};

// Títulos en Plus Jakarta Sans; el resto en Inter
const HEADINGS: Variant[] = ['h1', 'h2'];

export function Text({ variant = 'body', weight = 'regular', color, style, ...props }: TextProps) {
  const { colors } = useTheme();
  const isHeading = HEADINGS.includes(variant);

  return (
    <RNText
      style={[
        {
          fontFamily: isHeading ? fonts.heading.bold : fonts.body[weight],
          fontSize: fontSizes[variant],
          color: color ?? (isHeading ? colors.text.heading : colors.text.primary),
        },
        style,
      ]}
      {...props}
    />
  );
}
