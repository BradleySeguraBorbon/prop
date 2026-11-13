import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import { Button, Sheet, Text } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

import { updateContractTerms, type ContractDetail } from '../api';
import { contractTermsSchema, formToTerms, termsToForm, type ContractTermsForm } from '../schemas';
import { ContractTermsFields } from './ContractTermsFields';
import { LegalNotice } from './LegalNotice';

type EditContractSheetProps = {
  visible: boolean;
  contract: ContractDetail['contract'];
  onClose: () => void;
  onSaved: () => void;
};

/**
 * Editar detalles (mockup prop_modal_editar_detalles_contrato), sin el estado:
 * terminar o reactivar va en el menú del contrato. Se aplica sin la aceptación
 * del inquilino y queda en la bitácora. Quien la usa le cambia la key al abrirla, para
 * que el formulario empiece con los términos actuales.
 */
export function EditContractSheet({ visible, contract, onClose, onSaved }: EditContractSheetProps) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContractTermsForm>({ resolver: zodResolver(contractTermsSchema), defaultValues: termsToForm(contract) });

  const save = handleSubmit(async (values) => {
    setError(null);
    try {
      await updateContractTerms(contract.id, formToTerms(values));
      onSaved();
    } catch (reason) {
      setError(translateError(reason));
    }
  });

  return (
    <Sheet visible={visible} title={t('edit.title')} onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <ContractTermsFields control={control} errors={errors} />
        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Button label={t('edit.submit')} loading={isSubmitting} onPress={save} />
        <LegalNotice />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 4 },
});
