import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState, IconAlertCircle, IconFileText, IconLock, Screen, Text, TitleHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { translateError } from '@/lib/errors';
import { spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useReviewContext } from '../hooks/useReviewContext';
import { CounterpartReviewCard } from './CounterpartReviewCard';
import { MyReviewCard } from './MyReviewCard';

/**
 * Reseñas de un contrato finalizado (mockup prop_resenas), entre el inquilino y el
 * dueño, una sobre el otro. Revelación mutua: la de la otra parte queda oculta hasta
 * que ambas envían la suya o vence el plazo (lo resuelve RLS). Los gestores no reseñan.
 */
export function ReviewScreen({ contractId }: { contractId: string }) {
  const { t } = useTranslation('reviews');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { profile } = useAuth();
  const { data, error, isLoading, refetch } = useReviewContext(contractId);

  const header = (property?: string) => (
    <TitleHeader title={t('title')} subtitle={property ? t('subtitle', { property }) : undefined} />
  );

  if (!data) {
    return (
      <Screen header={header()} flush>
        {data === null ? (
          <EmptyState icon={IconFileText} title={t('notFound')} />
        ) : isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const { contract, reviews, counterpartReviewed } = data;
  const isTenant = contract.tenant_id === profile?.id;
  const isOwner = contract.property.owner_id === profile?.id;

  if (!profile || (!isTenant && !isOwner)) {
    return (
      <Screen header={header(contract.property.title)} flush>
        <EmptyState icon={IconLock} title={t('partiesOnly.title')} message={t('partiesOnly.message')} />
      </Screen>
    );
  }

  if (contract.status !== 'finalizado') {
    return (
      <Screen header={header(contract.property.title)} flush>
        <EmptyState icon={IconLock} title={t('notEnded.title')} message={t('notEnded.message')} />
      </Screen>
    );
  }

  const counterpart = isTenant ? contract.property.owner : contract.tenant;
  const counterpartName = counterpart?.name ?? t('otherParty');
  const recipientId = isTenant ? contract.property.owner_id : contract.tenant_id;
  const mine = reviews.find((review) => review.author_id === profile.id);
  const theirs = reviews.find((review) => review.author_id === recipientId);

  return (
    <Screen header={header(contract.property.title)} flush>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Section title={t('mine.title', { name: counterpartName })}>
          <MyReviewCard
            contractId={contract.id}
            authorId={profile.id}
            recipientId={recipientId}
            counterpartName={counterpartName}
            review={mine}
            deadline={contract.review_deadline}
            onSubmitted={refetch}
          />
        </Section>
        <Section title={t('theirs.title', { name: counterpartName })}>
          <CounterpartReviewCard
            counterpartName={counterpartName}
            review={theirs}
            counterpartReviewed={counterpartReviewed}
            deadline={contract.review_deadline}
          />
        </Section>
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.section}>
      <Text variant="body" weight="semibold" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const createStyles = (_theme: Theme) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
    content: { padding: spacing.screenX, gap: 16 },
    section: { gap: 8 },
  });
