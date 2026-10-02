import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ContractOverview } from '@/features/contracts/components/ContractOverview';

// Gestión de contrato (mockup prop_gestion_contrato_propietario). Dueño y gestores; el inquilino lo ve en su pestaña.
export default function ContractScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('contracts');
  return <ContractOverview contractId={id} title={t('detail.title')} showBack />;
}
