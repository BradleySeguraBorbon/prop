import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { translateError } from '@/lib/errors';

import { findManagerByEmail, inviteManager, type Assignment, type FoundManager, type ManagerRole } from '../api';

/**
 * Buscar un gestor por correo e invitarlo. `assignments` son las asignaciones
 * actuales de la propiedad: sirven para avisar si ya está y para reinvitar.
 */
export function useInviteManager(propertyId: string, assignments: Assignment[], onDone: () => void) {
  const { t } = useTranslation('managers');
  const [found, setFound] = useState<FoundManager | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setFound(null);
    setError(null);
  }

  async function search(email: string) {
    setIsSearching(true);
    reset();
    try {
      const manager = await findManagerByEmail(email);
      if (!manager) {
        setError(t('invite.notFound'));
        return;
      }
      const current = assignments.find((assignment) => assignment.manager_id === manager.id);
      if (current?.status === 'activo' || current?.status === 'pendiente') {
        setError(t('invite.alreadyAssigned'));
        return;
      }
      setFound(manager);
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsSearching(false);
    }
  }

  async function invite(role: ManagerRole) {
    if (!found) return;
    setIsInviting(true);
    setError(null);
    try {
      const previous = assignments.find((assignment) => assignment.manager_id === found.id);
      await inviteManager(propertyId, found.id, role, previous?.id);
      reset();
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsInviting(false);
    }
  }

  return { found, search, invite, reset, isSearching, isInviting, error };
}
