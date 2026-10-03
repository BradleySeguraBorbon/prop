import { useTranslation } from 'react-i18next';

import { useActiveContract } from '@/features/contracts/ActiveContractProvider';
import { ContractOverview } from '@/features/contracts/components/ContractOverview';

// Contrato activo del inquilino (mockup prop_gestion_contrato_inquilino). La pestaña solo existe si lo tiene.
export default function Contract() {
  const { t } = useTranslation('contracts');
  const { contract } = useActiveContract();
  return contract ? <ContractOverview contractId={contract.id} title={t('detail.myTitle')} /> : null;
}
