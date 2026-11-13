import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Header, Screen } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { PropertyForm } from '@/features/properties/components/PropertyForm';
import { EMPTY_PROPERTY_FORM } from '@/features/properties/form';
import { useCreateProperty } from '@/features/properties/hooks/useCreateProperty';

// Publicar propiedad (mockup prop_publicar_propiedad_formulario). Solo el propietario; es gratis.
export default function NewProperty() {
  const { profile } = useAuth();
  if (profile?.role !== 'propietario') return <Redirect href="/properties" />;
  return <NewPropertyForm ownerId={profile.id} />;
}

function NewPropertyForm({ ownerId }: { ownerId: string }) {
  const { t } = useTranslation('properties');
  const { submit, error } = useCreateProperty(ownerId);

  return (
    <Screen surface="card" scroll header={<Header title={t('form.newTitle')} fallbackHref="/properties" />}>
      <PropertyForm defaultValues={EMPTY_PROPERTY_FORM} submitLabel={t('form.publish')} error={error} onSubmit={submit} />
    </Screen>
  );
}
