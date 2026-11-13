import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { IconCalendar, IconList, SegmentedControl } from '@/components/ui';
import { radii, useStyles, type Theme } from '@/theme';

import type { ContractDetail } from '../api';
import { ContractAgenda } from './ContractAgenda';
import { ContractCalendar } from './ContractCalendar';

type EventsView = 'calendar' | 'agenda';

/**
 * Eventos del contrato en dos vistas: calendario (la del mockup, por defecto)
 * y "Próximos", una lista de lo que viene. El selector es el de Búsqueda (lista y mapa), en versión compacta.
 */
export function ContractEvents({ detail }: { detail: ContractDetail }) {
  const { t } = useTranslation('contracts');
  const styles = useStyles(createStyles);
  const [view, setView] = useState<EventsView>('calendar');

  return (
    <View style={styles.container}>
      {/* Selector discreto arriba a la izquierda, como lista y mapa en Búsqueda */}
      <View style={styles.toggle}>
        <SegmentedControl<EventsView>
          compact
          options={[
            { value: 'calendar', label: t('detail.calendar.views.calendar'), icon: IconCalendar },
            { value: 'agenda', label: t('detail.calendar.views.agenda'), icon: IconList },
          ]}
          value={view}
          onChange={setView}
        />
      </View>
      {view === 'calendar' ? <ContractCalendar detail={detail} /> : <ContractAgenda detail={detail} />}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    toggle: { alignSelf: 'flex-start' },
    container: {
      gap: 12,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
  });
