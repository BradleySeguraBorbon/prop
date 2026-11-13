import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { inviteManager, type Assignment, type ManagerRole } from '../api';

/**
 * Invitar a un gestor ya encontrado por correo. `assignments` son las
 * asignaciones actuales de la propiedad: si ya tuvo una, se reutiliza.
 */
export function useInviteManager(propertyId: string, assignments: Assignment[], onDone: () => void) {
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function invite(managerId: string, role: ManagerRole) {
    setIsInviting(true);
    setError(null);
    try {
      const previous = assignments.find((assignment) => assignment.manager_id === managerId);
      await inviteManager(propertyId, managerId, role, previous?.id);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsInviting(false);
    }
  }

  return { invite, isInviting, error, clearError: () => setError(null) };
}
