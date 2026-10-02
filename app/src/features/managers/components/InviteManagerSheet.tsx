import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { Button, Sheet, Text } from '@/components/ui';
import { UserEmailSearch } from '@/features/users/components/UserEmailSearch';
import { useUserEmailSearch } from '@/features/users/hooks/useUserEmailSearch';
import { useTheme } from '@/theme';

import type { Assignment, ManagerRole } from '../api';
import { useInviteManager } from '../hooks/useInviteManager';
import { RoleOptions } from './RoleOptions';

type InviteManagerSheetProps = {
  visible: boolean;
  propertyId: string;
  assignments: Assignment[];
  onClose: () => void;
  onInvited: () => void;
};

// Invitar gestor: se busca la cuenta por correo exacto (find_user_by_email) y se elige el subrol
export function InviteManagerSheet({ visible, propertyId, assignments, onClose, onInvited }: InviteManagerSheetProps) {
  const { t: tManagers } = useTranslation('managers');
  const { colors } = useTheme();
  const [role, setRole] = useState<ManagerRole>('mantenimiento');
  const search = useUserEmailSearch('gestor', {
    notFound: tManagers('invite.notFound'),
    validate: (manager) => {
      const current = assignments.find((assignment) => assignment.manager_id === manager.id);
      return current?.status === 'activo' || current?.status === 'pendiente' ? tManagers('invite.alreadyAssigned') : null;
    },
  });
  const { invite, isInviting, error, clearError } = useInviteManager(propertyId, assignments, () => {
    close();
    onInvited();
  });

  function close() {
    setRole('mantenimiento');
    search.reset();
    clearError();
    onClose();
  }

  return (
    <Sheet visible={visible} title={tManagers('invite.title')} onClose={close}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text variant="body" color={colors.text.secondary}>
          {tManagers('invite.hint')}
        </Text>
        <UserEmailSearch
          search={search}
          label={tManagers('invite.email')}
          placeholder={tManagers('invite.emailPlaceholder')}
        />

        {search.found ? <RoleOptions value={role} onChange={setRole} /> : null}

        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}

        {search.found ? (
          <Button
            label={tManagers('invite.submit')}
            loading={isInviting}
            onPress={() => search.found && invite(search.found.id, role)}
          />
        ) : (
          <Button label={tManagers('invite.search')} loading={search.isSearching} onPress={search.search} />
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 4 },
});
