import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, IconLanguage, Logo, Screen, Text } from '@/components/ui';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { LegalText } from '@/features/auth/components/LegalText';
import { LanguageSheet } from '@/features/profile/components/LanguageSheet';
import { readLanguagePreference, setLanguagePreference, type LanguagePreference } from '@/lib/i18n/language';
import { fontSizes, fonts, radii, useStyles, useTheme, type Theme } from '@/theme';

// Bienvenida (mockup 4. Login/prop_splash): marca y accesos a iniciar sesión, crear cuenta o Google
export default function Welcome() {
  const { t, i18n } = useTranslation(['auth', 'common', 'profile']);
  const { colors, statusBar } = useTheme();
  const styles = useStyles(createStyles);
  const [language, setLanguage] = useState<LanguagePreference>('system');
  const [languageOpen, setLanguageOpen] = useState(false);

  useEffect(() => {
    readLanguagePreference().then(setLanguage);
  }, []);

  async function changeLanguage(preference: LanguagePreference) {
    setLanguage(preference);
    setLanguageOpen(false);
    await setLanguagePreference(preference);
  }

  // Fondo de marca: barra de estado clara solo mientras esta pantalla está enfocada,
  // porque sigue montada debajo del login y del registro
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle(statusBar);
    }, [statusBar]),
  );

  return (
    <Screen surface="brand">
      {/* Idioma antes de iniciar sesión (QA-11): la misma hoja de Ajustes. No está en el mockup */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('profile:settings.language')}
        hitSlop={8}
        onPress={() => setLanguageOpen(true)}
        style={({ pressed }) => [styles.languageChip, pressed && styles.pressed]}
      >
        <IconLanguage size={14} color={colors.text.onBrand} />
        <Text variant="caption" weight="semibold" color={colors.text.onBrand}>
          {i18n.language.slice(0, 2).toUpperCase()}
        </Text>
      </Pressable>

      <View style={styles.brand}>
        <View style={styles.logo}>
          <Logo size={60} color={colors.brand[500]} />
        </View>
        <Text style={styles.name} accessibilityRole="header">
          {t('common:appName')}
        </Text>
        <Text variant="bodyLarge" color={colors.brand[100]} style={styles.tagline}>
          {t('welcome.tagline')}
        </Text>
      </View>

      <View style={styles.actions}>
        <Button label={t('welcome.signIn')} variant="onBrand" onPress={() => router.push('/login')} />
        <Button label={t('welcome.createAccount')} variant="onBrandSubtle" onPress={() => router.push('/register')} />
        <GoogleButton dividerLabel={t('login.orContinueWith')} label={t('login.google')} tone="onBrand" />
        <LegalText
          i18nKey="welcome.legal"
          color={colors.brand[100]}
          linkColor={colors.text.onBrand}
          variant="bodySmall"
          align="center"
        />
      </View>

      <LanguageSheet visible={languageOpen} value={language} onChange={changeLanguage} onClose={() => setLanguageOpen(false)} />
    </Screen>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    brand: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
    logo: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: colors.surface.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    name: { fontFamily: fonts.heading.bold, fontSize: fontSizes.h1 * 2, color: colors.text.onBrand, letterSpacing: -0.5 },
    tagline: { textAlign: 'center', maxWidth: 290, lineHeight: 24 },
    actions: { gap: 10 },
    languageChip: {
      alignSelf: 'flex-end',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 5,
      paddingHorizontal: 10,
      borderRadius: radii.pill,
      backgroundColor: colors.overlayOnBrand.medium,
    },
    pressed: { opacity: 0.7 },
  });
