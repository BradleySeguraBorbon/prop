import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme';

// Saludo con el nombre, título de la variante y avatar (la foto de perfil, o las iniciales si no hay), que abre Perfil
export function HomeHeader({ title }: { title: string }) {
  const { t } = useTranslation('home');
  const { colors } = useTheme();
  const { profile } = useAuth();

  return (
    <View style={styles.row}>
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
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  text: { flex: 1, gap: 2 },
  pressed: { opacity: 0.7 },
});
