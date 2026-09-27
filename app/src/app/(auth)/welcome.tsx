import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, SegmentedControl, Text, TextField } from '@/components/ui';
import { SUPPORTED_LANGUAGES, type Language } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme';

type Role = 'inquilino' | 'propietario' | 'gestor';

// TEMPORAL (etapas 1 y 2): vitrina para verificar tema, fuentes, i18n, conexión y sesión.
// La etapa 3 la reemplaza por la pantalla de bienvenida.
export default function Welcome() {
  const { t, i18n } = useTranslation('auth');
  const { colors } = useTheme();
  const [role, setRole] = useState<Role>('inquilino');

  // La conexión con Supabase se reporta en la terminal de `npx expo start`
  useEffect(() => {
    supabase
      .from('locations')
      .select('id', { count: 'exact', head: true })
      .then(({ count, error }) => console.log('[supabase]', error ? error.message : `ok, ${count} locations`));
  }, []);

  return (
    <Screen scroll style={styles.content}>
      <Text variant="h1">Prop</Text>
      <Text variant="bodyLarge">{t('welcome.tagline')}</Text>

      <SegmentedControl
        options={SUPPORTED_LANGUAGES.map((language) => ({ value: language, label: language.toUpperCase() }))}
        value={i18n.language as Language}
        onChange={(language) => i18n.changeLanguage(language)}
      />

      <SegmentedControl
        options={(['inquilino', 'propietario', 'gestor'] as const).map((value) => ({
          value,
          label: t(`roles.${value}`, { ns: 'common' }),
        }))}
        value={role}
        onChange={setRole}
      />
      <Text variant="body" color={colors.text.secondary}>
        {t(`register.roleHelp.${role}`)}
      </Text>

      <TextField label={t('login.email')} keyboardType="email-address" autoCapitalize="none" />
      <TextField label={t('register.phone')} prefix={t('register.phonePrefix')} keyboardType="phone-pad" />
      <TextField label={t('login.password')} secureTextEntry error={t('validation.passwordMin', { ns: 'common', min: 8 })} />

      <View style={styles.actions}>
        {/* TEMPORAL (etapa 2): entra con la cuenta de prueba hasta que exista el login */}
        <Button
          label={t('welcome.signIn')}
          onPress={() =>
            supabase.auth
              .signInWithPassword({ email: 'propietario@prop.test', password: 'Prueba123!' })
              .then(({ error }) => error && console.log('[auth]', error.message))
          }
        />
        <Button label={t('welcome.createAccount')} variant="secondary" />
        <Button label={t('login.forgotPassword')} variant="text" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  actions: { gap: 10, marginTop: 8 },
});
