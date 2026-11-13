import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Logo, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { fontSizes, fonts, radii, useStyles, useTheme, type Theme } from '@/theme';

/**
 * Encabezado de los inicios: arriba, la marca (logo y nombre) y el avatar, que abre Perfil
 * (la foto de perfil, o las iniciales si no hay); debajo, el saludo y el título de la variante.
 * La fila de marca no está en los mockups: se agregó para dar identidad a los inicios (QA-33).
 */
export function HomeHeader({ title }: { title: string }) {
  const { t } = useTranslation(['home', 'common']);
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { profile } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Logo size={22} />
          </View>
          <Text style={styles.name}>{t('common:appName')}</Text>
        </View>
        {profile ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('openProfile')}
            hitSlop={8}
            onPress={() => router.navigate('/profile')}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Avatar name={profile.name} lastName={profile.last_name} photoUrl={profile.profile_photo} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.text}>
        {profile ? (
          <Text variant="body" color={colors.text.secondary}>
            {t('greeting', { name: profile.name })}
          </Text>
        ) : null}
        <Text variant="h1" accessibilityRole="header">
          {title}
        </Text>
      </View>
    </View>
  );
}

const LOGO_TILE = 32;

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    container: { gap: 14 },
    brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    // El logo blanco sobre un recuadro de color de marca, como el ícono de la app
    logo: {
      width: LOGO_TILE,
      height: LOGO_TILE,
      borderRadius: radii.thumbnail,
      backgroundColor: colors.brand[500],
      alignItems: 'center',
      justifyContent: 'center',
    },
    name: { fontFamily: fonts.heading.bold, fontSize: fontSizes.h2, color: colors.brand[600], letterSpacing: -0.3 },
    text: { gap: 2 },
    pressed: { opacity: 0.7 },
  });
