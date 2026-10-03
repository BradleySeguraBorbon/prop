import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Avatar, IconSettingsAutomation, IconUser, Text } from '@/components/ui';
import { useFormatters } from '@/lib/format';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { LogbookEvent } from '../api';
import { useEventText } from '../hooks/useEventText';
import { useLogbookColors } from '../hooks/useLogbookColors';
import { logbookKind } from '../logbook';

type LogbookEntryProps = {
  event: LogbookEvent;
  /** Para no dibujar el tramo de línea que sobraría antes del primero o después del último evento del día */
  isFirst: boolean;
  isLast: boolean;
};

// Una entrada de la Bitácora: nodo de color + tarjeta con texto, descripción y autor (mockup prop_bitacora)
export function LogbookEntry({ event, isFirst, isLast }: LogbookEntryProps) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const eventText = useEventText();
  const kindColors = useLogbookColors();

  const dotColor = kindColors[logbookKind(event.event_type)];
  const time = format.time(new Date(event.created_at));
  const actorName = event.actor ? `${event.actor.name} ${event.actor.last_name}` : null;
  const actorLabel = event.actor_id === null ? t('logbook.system') : (actorName ?? t('logbook.unknownActor'));

  return (
    <View style={styles.row}>
      <View style={styles.rail}>
        {!isFirst ? <View style={[styles.line, styles.lineTop]} /> : null}
        {!isLast ? <View style={[styles.line, styles.lineBottom]} /> : null}
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      </View>
      <View style={styles.card}>
        <Text variant="bodySmall" weight="medium">
          {eventText(event)}
        </Text>
        {event.description ? (
          <Text variant="caption" color={colors.text.secondary} style={styles.description}>
            {event.description}
          </Text>
        ) : null}
        <View style={styles.footer}>
          {event.actor_id !== null && event.actor ? (
            <Avatar name={event.actor.name} lastName={event.actor.last_name} size={20} tone="tint" />
          ) : (
            <View style={styles.systemAvatar}>
              {event.actor_id === null ? (
                <IconSettingsAutomation size={11} color={colors.text.muted} />
              ) : (
                <IconUser size={11} color={colors.text.muted} />
              )}
            </View>
          )}
          <Text variant="caption" color={colors.text.secondary}>
            {actorLabel} · {time}
          </Text>
        </View>
      </View>
    </View>
  );
}

// timelineNode (tokens.ts): tamaño 8, color semantic.<tipo>.soft
const NODE_SIZE = 8;
const RAIL_WIDTH = 24;

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', paddingBottom: 12 },
    rail: { width: RAIL_WIDTH, alignItems: 'center' },
    line: { position: 'absolute', width: 1, left: RAIL_WIDTH / 2 - 0.5, backgroundColor: colors.border.default },
    lineTop: { top: 0, height: 10 },
    lineBottom: { top: 10, bottom: 0 },
    dot: { width: NODE_SIZE, height: NODE_SIZE, borderRadius: NODE_SIZE / 2, marginTop: 6 },
    card: {
      flex: 1,
      backgroundColor: colors.surface.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      borderRadius: radii.control,
      padding: 10,
      gap: 4,
    },
    description: { lineHeight: 16 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    systemAvatar: {
      width: 20,
      height: 20,
      borderRadius: radii.circle,
      backgroundColor: colors.surface.neutralChip,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
