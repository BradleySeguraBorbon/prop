import { useTranslation } from 'react-i18next';

import type { BadgeTone } from '@/components/ui';

import type { PropertyStatus } from '../api';
import type { PropertyBadge } from '../types';

const STATUS_TONE: Record<PropertyStatus, BadgeTone> = {
  publicada: 'info',
  ocupada: 'success',
  pausada: 'neutral',
  inactiva: 'neutral',
};

// Texto y tono del indicador de una propiedad en el idioma activo
export function useBadgeLabel() {
  const { t } = useTranslation('properties');

  return (badge: PropertyBadge): { label: string; tone: BadgeTone } => {
    switch (badge.kind) {
      case 'overdue':
        return { label: t('badge.overdue'), tone: 'warning' };
      case 'tickets':
        return { label: t('badge.tickets', { count: badge.count }), tone: 'warning' };
      case 'upToDate':
        return { label: t('badge.upToDate'), tone: 'success' };
      case 'status':
        return {
          label: badge.status === 'publicada' ? t('badge.available') : t(`status.${badge.status}`),
          tone: STATUS_TONE[badge.status],
        };
    }
  };
}
