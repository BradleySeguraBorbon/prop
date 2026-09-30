import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { Avatar, Button, Sheet, Text, TextField } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Assignment, ManagerRole } from '../api';
import { useInviteManager } from '../hooks/useInviteManager';
import { RoleOptions } from './RoleOptions';

const emailSchema = z.email();

type InviteManagerSheetProps = {
  visible: boolean;
  propertyId: string;
  assignments: Assignment[];
  onClose: () => void;
  onInvited: () => void;
};

// Invitar gestor: se busca la cuenta por correo exacto (find_user_by_email) y se elige el subrol
export function InviteManagerSheet({ visible, propertyId, assignments, onClose, onInvited }: InviteManagerSheetProps) {
  const { t } = useTranslation();
  const { t: tManagers } = useTranslation('managers');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [role, setRole] = useState<ManagerRole>('mantenimiento');
  const { found, search, invite, reset, isSearching, isInviting, error } = useInviteManager(propertyId, assignments, () => {
    close();
    onInvited();
  });

  function close() {
    setEmail('');
    setEmailError(undefined);
    setRole('mantenimiento');
    reset();
    onClose();
  }

  function submitSearch() {
    const parsed = emailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setEmailError(t('validation.invalidEmail'));
      return;
    }
    setEmailError(undefined);
    search(parsed.data);
  }

  return (
    <Sheet visible={visible} title={tManagers('invite.title')} onClose={close}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text variant="body" color={colors.text.secondary}>
          {tManagers('invite.hint')}
        </Text>
        <TextField
          label={tManagers('invite.email')}
          placeholder={tManagers('invite.emailPlaceholder')}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            if (found) reset();
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          returnKeyType="search"
          onSubmitEditing={submitSearch}
          error={emailError}
        />

        {found ? (
          <>
            <View style={styles.found}>
              <Avatar name={found.name} lastName={found.last_name} size={40} tone="tint" />
              <Text variant="bodyLarge" weight="medium" style={styles.flex}>
                {`${found.name} ${found.last_name}`}
              </Text>
            </View>
            <RoleOptions value={role} onChange={setRole} />
          </>
        ) : null}

        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        {found ? (
          <Button label={tManagers('invite.submit')} loading={isInviting} onPress={() => invite(role)} />
        ) : (
          <Button label={tManagers('invite.search')} loading={isSearching} onPress={submitSearch} />
        )}
      </ScrollView>
    </Sheet>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    content: { gap: 14, paddingBottom: 4 },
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
