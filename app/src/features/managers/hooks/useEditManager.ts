import { useState } from 'react';

import { translateError } from '@/lib/errors';

import { removeManager, setDefaultManager, updateManagerRole, type Assignment, type ManagerRole } from '../api';

// Guardar el subrol y el predeterminado de un gestor, o quitarle el acceso
export function useEditManager(propertyId: string, onDone: () => void) {
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(assignment: Assignment, role: ManagerRole, isDefault: boolean) {
    setIsSaving(true);
    setError(null);
    try {
      if (role !== assignment.role_id) await updateManagerRole(assignment.id, role);
      if (isDefault !== assignment.is_default) await setDefaultManager(propertyId, assignment.id, isDefault);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsSaving(false);
    }
  }

  async function remove(assignment: Assignment) {
    setIsRemoving(true);
    setError(null);
    try {
      await removeManager(assignment.id);
      onDone();
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsRemoving(false);
    }
  }

  return { save, remove, isSaving, isRemoving, error, clearError: () => setError(null) };
}
