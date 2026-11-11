import Svg, { G, Path } from 'react-native-svg';

import { useTheme } from '@/theme';

type LogoProps = {
  size?: number;
  /** Por defecto, el texto sobre fondo de marca (el logo es de un solo color y su segundo techo va a media opacidad) */
  color?: string;
};

// Logo de Propik. Mismos trazos que assets/brand/logo.svg: si se cambia el logo, actualizar también este componente
export function Logo({ size = 64, color }: LogoProps) {
  const { colors } = useTheme();
  const stroke = color ?? colors.text.onBrand;

  return (
    <Svg width={size} height={size} viewBox="0 0 512 512" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <G fill="none" stroke={stroke} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M346 214 V148" strokeWidth={30} />
        <Path d="M100 280 L256 140 L412 280" strokeWidth={40} />
        <Path d="M100 372 L256 232 L412 372" strokeWidth={40} opacity={0.5} />
      </G>
    </Svg>
  );
}
