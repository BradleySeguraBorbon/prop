import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState, Header, IconAlertCircle, Screen } from '@/components/ui';
import { PropertyForm } from '@/features/properties/components/PropertyForm';
import { useEditProperty } from '@/features/properties/hooks/useEditProperty';
import { translateError } from '@/lib/errors';
import { useTheme } from '@/theme';

// Editar propiedad (mockup prop_editar_propiedad). Solo el dueño: RLS rechaza a cualquier otro.
export default function EditProperty() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation('properties');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const { defaultValues, occupied, loadError, reload, submit, error } = useEditProperty(id);

  let content;
  if (defaultValues) {
    content = (
      <PropertyForm
        defaultValues={defaultValues}
        submitLabel={t('form.save')}
        publication={{ occupied }}
        error={error}
        onSubmit={submit}
      />
    );
  } else if (loadError) {
    content = (
      <EmptyState
        icon={IconAlertCircle}
        title={t('detail.loadError')}
        message={translateError(loadError)}
        action={{ label: tCommon('actions.retry'), onPress: reload }}
      />
    );
  } else {
    content = (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brand[500]} />
      </View>
    );
  }

  return (
    <Screen
      surface="card"
      scroll
      header={<Header title={t('form.editTitle')} fallbackHref={{ pathname: '/properties/[id]', params: { id } }} />}
    >
      {content}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
});
