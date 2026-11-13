import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Avatar, Button, Text } from '@/components/ui';
import { UserEmailSearch } from '@/features/users/components/UserEmailSearch';
import { useUserEmailSearch } from '@/features/users/hooks/useUserEmailSearch';
import { today, toISODate } from '@/lib/dates';
import { radii, useStyles, useTheme, type Theme } from '@/theme';

import { useCreateContractRequest } from '../hooks/useCreateContractRequest';
import { contractTermsSchema, formToTerms, PAYMENT_DAY_MIN, type ContractTermsForm } from '../schemas';
import { ContractTermsFields } from './ContractTermsFields';
import { LegalNotice } from './LegalNotice';

type FixedTenant = { id: string; name: string; last_name: string; profile_photo?: string | null };

type ContractRequestFormProps = {
  propertyId: string;
  /** Precio publicado de la propiedad: prellena el monto de una solicitud nueva */
  monthlyPrice: number;
  /**
   * Reactivación: el contrato terminado, su inquilino (sin búsqueda) y sus
   * términos para prellenar. Sin esto, es una solicitud nueva.
   */
  reactivation?: { contractId: string; tenant: FixedTenant; terms: ContractTermsForm };
  onSent: () => void;
};

/**
 * Solicitud de contrato: nueva (se busca al inquilino por correo con
 * find_user_by_email) o de reactivación (inquilino fijo). El contrato lo crea
 * o reactiva la base cuando el inquilino acepta.
 */
export function ContractRequestForm({ propertyId, monthlyPrice, reactivation, onSent }: ContractRequestFormProps) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const search = useUserEmailSearch('inquilino', { notFound: t('request.new.notFound') });
  const { submit, error } = useCreateContractRequest(onSent);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContractTermsForm>({
    resolver: zodResolver(contractTermsSchema),
    defaultValues: reactivation?.terms ?? {
      monthlyAmount: String(monthlyPrice),
      paymentDay: PAYMENT_DAY_MIN,
      startDate: toISODate(today()),
      endDate: null,
    },
  });
  const tenant = reactivation?.tenant ?? search.found;

  const send = handleSubmit((values) =>
    tenant
      ? submit({ propertyId, tenantId: tenant.id, contractId: reactivation?.contractId, ...formToTerms(values) })
      : undefined,
  );

  return (
    <View style={styles.form}>
      <Text variant="body" color={colors.text.secondary}>
        {reactivation ? t('reactivate.hint') : t('request.new.hint')}
      </Text>

      {reactivation ? (
        <View style={styles.tenant}>
          <Avatar name={reactivation.tenant.name} lastName={reactivation.tenant.last_name} photoUrl={reactivation.tenant.profile_photo} size={40} tone="tint" />
          <Text variant="bodyLarge" weight="medium" style={styles.flex}>
            {`${reactivation.tenant.name} ${reactivation.tenant.last_name}`}
          </Text>
        </View>
      ) : (
        <UserEmailSearch search={search} label={t('request.new.email')} placeholder={t('request.new.emailPlaceholder')} />
      )}

      {!tenant ? (
        <Button label={t('request.new.search')} loading={search.isSearching} onPress={search.search} />
      ) : (
        <>
          {reactivation ? null : (
            <Text variant="body" weight="medium" color={colors.text.link} onPress={search.reset} style={styles.link}>
              {t('request.new.changeTenant')}
            </Text>
          )}

          <Text variant="sectionTitle" weight="semibold">
            {t('request.new.terms')}
          </Text>
          <ContractTermsFields control={control} errors={errors} />

          {error ? (
            <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Button label={t('request.new.submit')} loading={isSubmitting} onPress={send} />
          <LegalNotice />
        </>
      )}
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    form: { gap: 16 },
    link: { alignSelf: 'flex-start' },
    tenant: {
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
