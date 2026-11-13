import { useCallback } from 'react';

import type { Profile } from '@/features/auth/types';
import { useFocusQuery } from '@/lib/useFocusQuery';

import { fetchProfileStats } from '../api';

// Métricas del perfil según el rol; se refrescan al volver a la pestaña
export function useProfileStats(profile: Profile | null) {
  const fetcher = useCallback(async () => (profile ? fetchProfileStats(profile) : []), [profile]);
  return useFocusQuery(fetcher);
}
