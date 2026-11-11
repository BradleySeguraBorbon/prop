import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type ExpandableTextProps = {
  text: string;
  /** Líneas visibles antes de "Ver más" */
  lines?: number;
  moreLabel: string;
  lessLabel: string;
};

/**
 * Texto largo recortado a unas líneas, con "Ver más" / "Ver menos" solo si de verdad no cabe.
 * Una copia invisible y sin límite mide cuántas líneas ocupa el texto completo.
 */
export function ExpandableText({ text, lines = 4, moreLabel, lessLabel }: ExpandableTextProps) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  return (
    <View>
      <Text
        variant="body"
        color={colors.text.secondary}
        style={styles.measure}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onTextLayout={(event) => setOverflows(event.nativeEvent.lines.length > lines)}
      >
        {text}
      </Text>
      <Text variant="body" color={colors.text.secondary} numberOfLines={expanded ? undefined : lines}>
        {text}
      </Text>
      {overflows ? (
        <Text variant="body" weight="medium" color={colors.text.link} onPress={() => setExpanded((value) => !value)}>
          {expanded ? lessLabel : moreLabel}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Mismo ancho que el texto visible, fuera de la vista
  measure: { position: 'absolute', left: 0, right: 0, opacity: 0 },
});
