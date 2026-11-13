import { useFocusEffect } from 'expo-router';

import { useAuth } from '@/features/auth/AuthProvider';
import { useActiveContract } from '@/features/contracts/ActiveContractProvider';
import { ManagerHome } from '@/features/home/components/ManagerHome';
import { OwnerHome } from '@/features/home/components/OwnerHome';
import { SeekerHome } from '@/features/home/components/SeekerHome';
import { TenantHome } from '@/features/home/components/TenantHome';

// Inicio: una variante por rol y, para el inquilino, según si tiene contrato activo
export default function Home() {
  const { profile } = useAuth();
  const { contract, refresh } = useActiveContract();

  // Al volver al inicio se revisa si el contrato cambió (el dueño pudo crearlo o finalizarlo)
  useFocusEffect(refresh);

  switch (profile?.role) {
    case 'propietario':
      return <OwnerHome ownerId={profile.id} />;
    case 'gestor':
      return <ManagerHome managerId={profile.id} />;
    default:
      if (!profile) return null;
      return contract ? <TenantHome contract={contract} /> : <SeekerHome tenantId={profile.id} />;
  }
}
