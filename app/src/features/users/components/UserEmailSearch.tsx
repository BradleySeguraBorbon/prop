import { StyleSheet, View } from 'react-native';

import { Avatar, Text, TextField } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { UserEmailSearchState } from '../hooks/useUserEmailSearch';

type UserEmailSearchProps = {
  search: UserEmailSearchState;
  label: string;
  placeholder: string;
};

// Campo de correo, la cuenta encontrada y el error de búsqueda. Los botones los pone cada pantalla.
export function UserEmailSearch({ search, label, placeholder }: UserEmailSearchProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { email, setEmail, emailError, found, error } = search;

  return (
    <>
      <TextField
        label={label}
        placeholder={placeholder}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="search"
        onSubmitEditing={search.search}
        error={emailError}
      />

      {found ? (
        <View style={styles.found}>
          <Avatar name={found.name} lastName={found.last_name} photoUrl={found.profile_photo} size={40} tone="tint" />
          <Text variant="bodyLarge" weight="medium" style={styles.flex}>
            {`${found.name} ${found.last_name}`}
          </Text>
        </View>
      ) : null}

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    found: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radii.control,
      backgroundColor: colors.surface.card,
      borderWidth: 1,
      borderColor: colors.border.default,
    },
    flex: { flex: 1 },
  });
