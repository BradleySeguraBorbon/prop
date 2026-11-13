import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { IconHeart, IconHistory, IconSearch, IconSparkles, IconStar, Text } from '@/components/ui';
import { TenantRequests } from '@/features/contracts/components/TenantRequests';
import { spacing, useTheme } from '@/theme';

import { useRecommendedProperties } from '../hooks/useRecommendedProperties';
import { HeroCard, HeroLink } from './HeroCard';
import { HomeScaffold } from './HomeScaffold';
import { PROPERTY_CARD_WIDTH, PropertyCard } from './PropertyCard';
import { QuickActions } from './QuickActions';

// Inicio del inquilino sin contrato (mockup 0. Global/Home/prop_home_inquilino_sin_contrato)
export function SeekerHome({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation('home');
  const { colors } = useTheme();
  const { data, error, isLoading, refetch } = useRecommendedProperties();

  return (
    <HomeScaffold title={t('seeker.title')} isLoading={isLoading} error={error} hasData={!!data} onRetry={refetch}>
      {data ? (
        <>
          {/* Solicitudes de contrato del dueño: aceptar una crea el contrato */}
          <TenantRequests tenantId={tenantId} />

          <HeroCard>
            <Text variant="body" color={colors.brand[100]}>
              {t('seeker.prompt')}
            </Text>
            <HeroLink icon={IconSparkles} label={t('seeker.search')} onPress={() => router.push('/search')} />
            <Text variant="bodySmall" color={colors.brand[100]}>
              {t('seeker.example')}
            </Text>
          </HeroCard>

          <QuickActions
            actions={[
              // El mapa se alcanza con el selector lista/mapa de la búsqueda
              { key: 'search', icon: IconSearch, label: t('quickActions.search'), onPress: () => router.push('/search') },
              { key: 'saved', icon: IconHeart, label: t('quickActions.saved'), onPress: () => router.navigate('/saved') },
              { key: 'history', icon: IconHistory, label: t('quickActions.history'), onPress: () => router.push('/contracts/history') },
              // Las reseñas se hacen desde cada contrato: el historial marca las pendientes
              { key: 'reviews', icon: IconStar, label: t('quickActions.reviews'), onPress: () => router.push('/contracts/history') },
            ]}
          />

          <View style={styles.section}>
            <Text variant="sectionTitle" weight="semibold">
              {t('seeker.recommended')}
            </Text>
            {data.length === 0 ? (
              <Text variant="body" color={colors.text.secondary}>
                {t('seeker.noRecommendations')}
              </Text>
            ) : (
              // Carrusel horizontal que llega hasta los bordes de la pantalla. Se detiene en cada
              // tarjeta y frena rápido: mientras sigue deslizándose, el primer toque solo lo detiene
              // y parecía que las tarjetas no respondían
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={PROPERTY_CARD_WIDTH + CARD_GAP}
                decelerationRate="fast"
                style={styles.carousel}
                contentContainerStyle={styles.cards}
              >
                {data.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </ScrollView>
            )}
          </View>
        </>
      ) : null}
    </HomeScaffold>
  );
}

// El mismo margen lateral de Screen, para que el carrusel ocupe todo el ancho
const SCREEN_X = spacing.screenX * 1.5;
const CARD_GAP = 12;

const styles = StyleSheet.create({
  section: { gap: 10 },
  carousel: { marginHorizontal: -SCREEN_X },
  cards: { gap: CARD_GAP, paddingHorizontal: SCREEN_X },
});
