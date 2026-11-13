import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { Button, IconMail, Sheet, SwitchRow, Text } from '@/components/ui';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import type { Assignment, ManagerRole } from '../api';
import { useEditManager } from '../hooks/useEditManager';
import { RoleOptions } from './RoleOptions';

type EditManagerSheetProps = {
  propertyId: string;
  /** Asignación que se edita; null cierra la hoja */
  assignment: Assignment | null;
  /** Sin plan activo solo se puede quitar el acceso */
  canEdit: boolean;
  onClose: () => void;
  onChanged: () => void;
};

// Editar gestor (mockup prop_modal_asignar_gestor_propiedad): subrol, tickets nuevos y quitar acceso
export function EditManagerSheet({ propertyId, assignment, canEdit, onClose, onChanged }: EditManagerSheetProps) {
  return (
    <Sheet visible={!!assignment} title={assignment?.manager ? `${assignment.manager.name} ${assignment.manager.last_name}` : ''} onClose={onClose}>
      {/* La key reinicia el formulario al abrir otro gestor */}
      {assignment ? (
        <EditManagerForm
          key={assignment.id}
          propertyId={propertyId}
          assignment={assignment}
          canEdit={canEdit}
          onDone={() => {
            onClose();
            onChanged();
          }}
        />
      ) : null}
    </Sheet>
  );
}

type EditManagerFormProps = {
  propertyId: string;
  assignment: Assignment;
  canEdit: boolean;
  onDone: () => void;
};

function EditManagerForm({ propertyId, assignment, canEdit, onDone }: EditManagerFormProps) {
  const { t } = useTranslation('managers');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [role, setRole] = useState<ManagerRole>(assignment.role_id);
  const [isDefault, setIsDefault] = useState(assignment.is_default);
  const { save, remove, isSaving, isRemoving, error } = useEditManager(propertyId, onDone);
  // Solo un gestor activo recibe tickets; el pendiente lo decide al aceptar
  const isActive = assignment.status === 'activo';

  function confirmRemove() {
    Alert.alert(t('edit.removeConfirm.title'), t('edit.removeConfirm.message'), [
      { text: t('edit.removeConfirm.cancel'), style: 'cancel' },
      { text: t('edit.remove'), style: 'destructive', onPress: () => remove(assignment) },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {assignment.email ? (
        <View style={styles.email}>
          <IconMail size={16} color={colors.text.muted} />
          <Text variant="body" color={colors.text.secondary}>
            {assignment.email}
          </Text>
        </View>
      ) : null}

      {canEdit ? (
        <>
          <RoleOptions value={role} onChange={setRole} />
          {isActive ? (
            <SwitchRow
              label={t('edit.receivesTickets')}
              description={t('edit.receivesTicketsHint')}
              value={isDefault}
              onChange={setIsDefault}
            />
          ) : null}
        </>
      ) : (
        <Text variant="body" color={colors.text.secondary}>
          {t('inactivePlan')}
        </Text>
      )}

      {error ? (
        <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <View style={styles.buttons}>
        <Button
          label={t('edit.remove')}
          variant="danger"
          loading={isRemoving}
          disabled={isSaving}
          onPress={confirmRemove}
          style={styles.flex}
        />
        {canEdit ? (
          <Button
            label={t('edit.save')}
            loading={isSaving}
            disabled={isRemoving}
            onPress={() => save(assignment, role, isActive && isDefault)}
            style={styles.flex}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    content: { gap: 14, paddingBottom: 4 },
    email: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 12,
      borderRadius: radii.control,
      backgroundColor: colors.surface.neutralChip,
    },
    buttons: { flexDirection: 'row', gap: 10 },
    flex: { flex: 1 },
  });
