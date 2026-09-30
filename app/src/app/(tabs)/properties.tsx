import { useAuth } from '@/features/auth/AuthProvider';
import { ManagerPanel } from '@/features/properties/components/ManagerPanel';
import { OwnerPanel } from '@/features/properties/components/OwnerPanel';

// Panel de propiedades: el propietario ve las suyas; el gestor, las asignadas y sus invitaciones
export default function Properties() {
  const { profile } = useAuth();

  switch (profile?.role) {
    case 'propietario':
      return <OwnerPanel ownerId={profile.id} />;
    case 'gestor':
      return <ManagerPanel managerId={profile.id} />;
    default:
      // El inquilino no tiene esta pestaña (ver (tabs)/_layout.tsx)
      return null;
  }
}
