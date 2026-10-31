import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, IconHome, Screen, Text } from '@/components/ui';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { LegalText } from '@/features/auth/components/LegalText';
import { fontSizes, fonts, useStyles, useTheme, type Theme } from '@/theme';

// Bienvenida (mockup 4. Login/prop_splash): marca y accesos a iniciar sesión, crear cuenta o Google
export default function Welcome() {
  const { t } = useTranslation('auth');
  const { colors, statusBar } = useTheme();
  const styles = useStyles(createStyles);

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
      <View style={styles.brand}>
        <View style={styles.logo}>
          <IconHome size={36} color={colors.brand[500]} />
        </View>
        <Text style={styles.name} accessibilityRole="header">
          Prop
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
    // El nombre de la marca no se traduce
    name: { fontFamily: fonts.heading.bold, fontSize: fontSizes.h1 * 2, color: colors.text.onBrand, letterSpacing: -0.5 },
    tagline: { textAlign: 'center', maxWidth: 290, lineHeight: 24 },
    actions: { gap: 10 },
  });
