import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import i18n, { deviceLanguage, SUPPORTED_LANGUAGES, type Language } from './index';

/** 'system' sigue el idioma del teléfono */
export type LanguagePreference = 'system' | Language;

export const LANGUAGE_PREFERENCES = ['system', ...SUPPORTED_LANGUAGES] as const satisfies readonly LanguagePreference[];

const STORAGE_KEY = 'prop.language';

function isPreference(value: string | null): value is LanguagePreference {
  return LANGUAGE_PREFERENCES.some((preference) => preference === value);
}

function resolve(preference: LanguagePreference): Language {
  return preference === 'system' ? deviceLanguage() : preference;
}

/** Preferencia guardada en el dispositivo; si no hay o no se puede leer, el idioma del teléfono */
export async function readLanguagePreference(): Promise<LanguagePreference> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return isPreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

/** Guarda la preferencia y cambia el idioma de toda la app al instante */
export async function setLanguagePreference(preference: LanguagePreference) {
  await AsyncStorage.setItem(STORAGE_KEY, preference);
  await i18n.changeLanguage(resolve(preference));
}

/**
 * Aplica la preferencia guardada al abrir la app. Devuelve true cuando terminó,
 * para que el splash no se oculte antes y la app no cambie de idioma a la vista.
 */
export function useStoredLanguage() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readLanguagePreference()
      .then((preference) => i18n.changeLanguage(resolve(preference)))
      .finally(() => setReady(true));
  }, []);

  return ready;
}
