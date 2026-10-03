import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { translateError } from '@/lib/errors';
import type { Enums } from '@/types/database';

import { findUserByEmail, type FoundUser } from '../api';

const emailSchema = z.email();

type Options = {
  /** Mensaje ya traducido cuando no hay una cuenta de ese rol con el correo */
  notFound: string;
  /** Mensaje ya traducido si la cuenta encontrada no sirve (ej. ya asignada), o null */
  validate?: (user: FoundUser) => string | null;
};

/**
 * Buscar una cuenta por correo exacto (gestor al invitarlo, inquilino al
 * enviarle un contrato). Cambiar el correo descarta el resultado anterior.
 */
export function useUserEmailSearch(role: Enums<'user_role'>, { notFound, validate }: Options) {
  const { t } = useTranslation();
  const [email, setEmailValue] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [found, setFound] = useState<FoundUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  function setEmail(value: string) {
    setEmailValue(value);
    setFound(null);
    setError(null);
  }

  function reset() {
    setEmailValue('');
    setEmailError(undefined);
    setFound(null);
    setError(null);
  }

  async function search() {
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setEmailError(t('validation.invalidEmail'));
      return;
    }
    setEmailError(undefined);
    setFound(null);
    setError(null);
    setIsSearching(true);
    try {
      const user = await findUserByEmail(parsed.data, role);
      if (!user) {
        setError(notFound);
        return;
      }
      const invalid = validate?.(user) ?? null;
      if (invalid) {
        setError(invalid);
        return;
      }
      setFound(user);
    } catch (reason) {
      setError(translateError(reason));
    } finally {
      setIsSearching(false);
    }
  }

  return { email, setEmail, emailError, found, error, isSearching, search, reset };
}

export type UserEmailSearchState = ReturnType<typeof useUserEmailSearch>;
