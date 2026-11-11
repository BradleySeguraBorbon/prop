import { router } from 'expo-router';
import { useState, type ComponentType, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import {
  Avatar,
  EmptyState,
  IconAlertCircle,
  IconArrowLeft,
  IconCalendarPlus,
  IconCash,
  IconChevronRight,
  IconClock,
  IconDotsVertical,
  IconEdit,
  IconFileText,
  IconLock,
  IconPlus,
  IconStar,
  IconTool,
  Screen,
  Text,
} from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { InactivePlanNotice } from '@/features/subscriptions/components/InactivePlanNotice';
import { daysBetween, today } from '@/lib/dates';
import { translateError } from '@/lib/errors';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import { useContractDetail } from '../hooks/useContractDetail';
import { nextPaymentDate } from '../payments';
import { AddEventSheet } from './AddEventSheet';
import { ContractEvents } from './ContractEvents';
import { ContractMenuSheet } from './ContractMenuSheet';
import { ContractTerms } from './ContractTerms';
import { EditContractSheet } from './EditContractSheet';

type IconComponent = ComponentType<{ size?: number; color?: string }>;
type OpenSheet = 'edit' | 'event' | 'menu' | null;

type ContractOverviewProps = {
  contractId: string;
  /** "Contrato" (dueño y gestores) o "Mi contrato" (pestaña del inquilino) */
  title: string;
  /** Pantalla apilada con flecha de volver; la pestaña del inquilino no la lleva */
  showBack?: boolean;
};

/**
 * Gestión de contrato (mockups prop_gestion_contrato_propietario / _inquilino).
 * Banda curva "protagonista" de nivel 2 con la contraparte y dos métricas;
 * debajo, la barra flotante de acciones (solo con `contrato`), datos del
 * contrato, eventos (calendario o agenda) y la cuadrícula de Gestión.
 * Sin plan vigente nadie escribe: el aviso reemplaza la barra de acciones.
 * Va dentro de <Screen bleedTop>: la banda pasa detrás de la barra de estado y suma
 * insets.top; Screen se encarga del borde inferior y el teclado.
 * Al bajar, la banda se va con el scroll y aparece arriba una versión compacta
 * (nombre, estado y propiedad) que acompaña al usuario; al subir, vuelve la completa.
 */
export function ContractOverview({ contractId, title, showBack = false }: ContractOverviewProps) {
  const { t } = useTranslation('contracts');
  const { t: tCommon } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { data, error, isLoading, refetch } = useContractDetail(contractId);
  // En la pestaña, la barra de pestañas ya cubre el borde inferior; apilada, Screen respeta la del sistema
  const edges: Edge[] = showBack ? ['top', 'bottom', 'left', 'right'] : ['top', 'left', 'right'];
  const [sheet, setSheet] = useState<OpenSheet>(null);
  // Cambia en cada apertura: las hojas siguen montadas para animar su salida, y la key nueva
  // vuelve a crearlas al abrirse, con el formulario limpio
  const [opened, setOpened] = useState(0);

  // Encabezado compacto: aparece cuando la banda completa ya casi salió de la pantalla
  const scrollY = useSharedValue(0);
  const bandHeight = useSharedValue(0);
  const compactHeight = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  const compactStyle = useAnimatedStyle(() => {
    // Hasta medir las dos bandas el rango no existe: sin esto, si la compacta se mide antes que la
    // completa, `end` queda en 1 y la compacta se ve un instante sobre la completa al entrar
    if (bandHeight.value === 0 || compactHeight.value === 0) return { opacity: 0, transform: [{ translateY: -COMPACT_SLIDE }] };
    const end = Math.max(bandHeight.value - compactHeight.value, 1);
    const progress = interpolate(scrollY.value, [end - COMPACT_FADE, end], [0, 1], Extrapolation.CLAMP);
    return { opacity: progress, transform: [{ translateY: (1 - progress) * -COMPACT_SLIDE }] };
  });

  const topBar = (menu?: () => void) => (
    <View style={styles.topBar}>
      {showBack ? (
        <CircleButton icon={IconArrowLeft} label={tCommon('actions.back')} onPress={goBack} />
      ) : (
        <View style={styles.circleSpacer} />
      )}
      <Text variant="body" color={colors.brand[100]}>
        {title}
      </Text>
      {menu ? <CircleButton icon={IconDotsVertical} label={t('detail.menu')} onPress={menu} /> : <View style={styles.circleSpacer} />}
    </View>
  );

  if (!data) {
    return (
      <Screen bleedTop flush edges={edges}>
        <View style={[styles.band, { paddingTop: insets.top + 14 }]}>{topBar()}</View>
        {data === null ? (
          <EmptyState icon={IconFileText} title={t('detail.notFound')} />
        ) : isLoading || !error ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.brand[500]} />
          </View>
        ) : (
          <EmptyState
            icon={IconAlertCircle}
            title={t('detail.loadError')}
            message={translateError(error)}
            action={{ label: tCommon('actions.retry'), onPress: refetch }}
          />
        )}
      </Screen>
    );
  }

  const { contract, canContract, isActive, tickets } = data;
  const isTenant = contract.tenant_id === profile?.id;
  // Las reseñas son entre el inquilino y el dueño, no un permiso: los gestores no reseñan
  const isReviewer = isTenant || contract.property.owner_id === profile?.id;
  const isOpen = contract.status === 'activo';
  const counterpart = isTenant ? contract.property.owner : contract.tenant;
  const place = [contract.property.title, contract.property.location?.locality].filter(Boolean).join(', ');
  const openTickets = tickets.filter((ticket) => ticket.status !== 'resuelto').length;
  const canWrite = canContract && isActive;
  const showActions = canWrite && isOpen;

  const next = isOpen ? nextPaymentDate(contract, data.payments, today()) : null;
  const daysLeft = next ? daysBetween(today(), next) : null;
  const nextLabel =
    daysLeft === null ? t('detail.noUpcoming') : daysLeft <= 0 ? t('detail.today') : t('detail.inDays', { count: daysLeft });

  const menu = canWrite ? () => openSheet('menu') : undefined;

  // Nombre de la contraparte, estado y propiedad. En la banda completa se leen enteros;
  // en la compacta, una línea cada uno, porque esa banda existe para ocupar poco
  const role = tCommon(isTenant ? 'roles.propietario' : 'roles.inquilino');
  const personInfo = (compact: boolean) => (
    <View style={styles.flex}>
      {/* Quién es la persona de la banda: el dueño para el inquilino, el inquilino para la gestión */}
      {compact ? null : (
        <Text variant="caption" color={colors.brand[100]}>
          {role}
        </Text>
      )}
      <View style={styles.nameRow}>
        <Text variant="h2" color={colors.text.onBrand} numberOfLines={compact ? 1 : undefined} style={styles.shrink}>
          {counterpart ? `${counterpart.name} ${counterpart.last_name}` : ''}
        </Text>
        <View style={styles.statusPill}>
          <Text variant="micro" color={colors.text.onBrand} numberOfLines={1}>
            {tCommon(`contracts.status.${contract.status}`)}
          </Text>
        </View>
      </View>
      {/* En la compacta, el rol va junto a la propiedad, para dar contexto sin ocupar otra línea */}
      <Text variant="bodySmall" color={colors.brand[100]} numberOfLines={compact ? 1 : undefined}>
        {compact ? `${role} · ${place}` : place}
      </Text>
    </View>
  );

  function openSheet(next: Exclude<OpenSheet, null>) {
    setOpened((value) => value + 1);
    setSheet(next);
  }

  function closeAndRefresh() {
    setSheet(null);
    refetch();
  }

  return (
    <Screen bleedTop flush edges={edges}>
      <Animated.ScrollView contentContainerStyle={styles.scroll} onScroll={onScroll} scrollEventThrottle={16}>
        <View
          onLayout={(event) => {
            bandHeight.value = event.nativeEvent.layout.height;
          }}
          style={[styles.band, showActions && styles.bandWithBar, { paddingTop: insets.top + 14 }]}
        >
          {topBar(menu)}

          <View style={styles.person}>
            {counterpart ? <Avatar name={counterpart.name} lastName={counterpart.last_name} photoUrl={counterpart.profile_photo} size={44} tone="onBrand" /> : null}
            {personInfo(false)}
          </View>

          {isOpen ? (
            <View style={styles.stats}>
              <Stat label={t('detail.nextPayment')} value={nextLabel} />
              <Stat
                label={isTenant ? t('detail.myOpenTickets') : t('detail.openTickets')}
                value={openTickets > 0 ? t('detail.pending', { count: openTickets }) : t('detail.noTickets')}
              />
            </View>
          ) : null}
        </View>

        {showActions ? (
          <View style={styles.actionBar}>
            <BarAction icon={IconEdit} label={t('detail.edit')} onPress={() => openSheet('edit')} />
            <View style={styles.barDivider} />
            <BarAction icon={IconCalendarPlus} label={t('detail.addEvent')} onPress={() => openSheet('event')} />
          </View>
        ) : null}

        <View style={styles.body}>
          {!isActive ? <InactivePlanNotice /> : null}

          <Section
            title={t('detail.terms')}
            aside={
              isTenant ? (
                <View style={styles.readOnly}>
                  <IconLock size={12} color={colors.text.muted} />
                  <Text variant="caption" color={colors.text.muted}>
                    {t('detail.readOnly')}
                  </Text>
                </View>
              ) : null
            }
          >
            <ContractTerms terms={contract} />
          </Section>

          <Section
            title={t('detail.events')}
            aside={
              showActions ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('detail.addEvent')}
                  hitSlop={10}
                  onPress={() => openSheet('event')}
                  style={styles.addButton}
                >
                  <IconPlus size={16} color={colors.brand[500]} />
                </Pressable>
              ) : null
            }
          >
            <ContractEvents detail={data} />
          </Section>

          <Section title={t('detail.management')}>
            <View style={styles.grid}>
              {/* Pagos: inquilino y `pagos`; el gestor de mantenimiento lo ve bloqueado */}
              {isTenant || data.canPayments ? (
                <Tile
                  icon={IconCash}
                  label={t('detail.actions.payments')}
                  onPress={() => router.push({ pathname: '/contracts/[id]/payments', params: { id: contractId } })}
                />
              ) : (
                <Tile icon={IconLock} label={t('detail.actions.payments')} helper={t('detail.actions.noAccess')} locked />
              )}
              <Tile
                icon={IconTool}
                label={t('detail.actions.tickets')}
                badge={openTickets}
                onPress={() => router.push({ pathname: '/contracts/[id]/tickets', params: { id: contractId } })}
              />
              <Tile
                icon={IconClock}
                label={t('detail.actions.logbook')}
                onPress={() => router.push({ pathname: '/contracts/[id]/logbook', params: { id: contractId } })}
              />
              {isOpen ? (
                <Tile icon={IconLock} label={t('detail.actions.reviews')} helper={t('detail.actions.reviewsLocked')} locked />
              ) : isReviewer ? (
                <Tile
                  icon={IconStar}
                  label={t('detail.actions.reviews')}
                  onPress={() => router.push({ pathname: '/contracts/[id]/review', params: { id: contractId } })}
                />
              ) : (
                <Tile icon={IconLock} label={t('detail.actions.reviews')} helper={t('detail.actions.reviewsParties')} locked />
              )}
            </View>
          </Section>

          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            style={styles.historyLink}
            onPress={() =>
              router.push(
                isTenant
                  ? '/contracts/history'
                  : { pathname: '/contracts/history', params: { propertyId: contract.property.id } },
              )
            }
          >
            <Text variant="bodySmall" color={colors.text.link}>
              {isTenant ? t('detail.myHistory') : t('detail.history')}
            </Text>
            <IconChevronRight size={14} color={colors.text.link} />
          </Pressable>
        </View>
      </Animated.ScrollView>

      {/* Mismos botones en la misma posición que la banda: aunque esté invisible, tocarlos hace lo mismo */}
      <Animated.View
        pointerEvents="box-none"
        onLayout={(event) => {
          compactHeight.value = event.nativeEvent.layout.height;
        }}
        style={[styles.compact, { paddingTop: insets.top + 14 }, compactStyle]}
      >
        <View style={styles.compactRow}>
          {showBack ? <CircleButton icon={IconArrowLeft} label={tCommon('actions.back')} onPress={goBack} /> : null}
          {personInfo(true)}
          {menu ? <CircleButton icon={IconDotsVertical} label={t('detail.menu')} onPress={menu} /> : null}
        </View>
      </Animated.View>

      <EditContractSheet
        key={`edit-${opened}`}
        visible={sheet === 'edit'}
        contract={contract}
        onClose={() => setSheet(null)}
        onSaved={closeAndRefresh}
      />
      <AddEventSheet
        key={`event-${opened}`}
        visible={sheet === 'event'}
        contractId={contract.id}
        onClose={() => setSheet(null)}
        onAdded={closeAndRefresh}
      />
      <ContractMenuSheet
        key={`menu-${opened}`}
        visible={sheet === 'menu'}
        contract={contract}
        onClose={() => setSheet(null)}
        onChanged={closeAndRefresh}
      />
    </Screen>
  );
}

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/properties');
}

// Botón redondo translúcido de la banda (volver y ⋮)
function CircleButton({ icon: Icon, label, onPress }: { icon: IconComponent; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPress={onPress} style={styles.circle}>
      <Icon size={18} color={colors.text.onBrand} />
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.stat}>
      <Text variant="caption" color={colors.brand[100]} numberOfLines={1}>
        {label}
      </Text>
      <Text variant="bodyLarge" weight="semibold" color={colors.text.onBrand} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function BarAction({ icon: Icon, label, onPress }: { icon: IconComponent; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.barAction, pressed && styles.pressed]}>
      <Icon size={16} color={colors.text.onTint} />
      <Text variant="bodySmall" weight="medium" color={colors.text.onTint}>
        {label}
      </Text>
    </Pressable>
  );
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text variant="sectionTitle" weight="semibold">
          {title}
        </Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

type TileProps = {
  icon: IconComponent;
  label: string;
  /** Contador rojo en la esquina (ej. tickets abiertos); 0 no se muestra */
  badge?: number;
  /** Función bloqueada (lockedFeatureCard), ej. Reseñas antes de finalizar */
  locked?: boolean;
  helper?: string;
  /** Sin ella, el tile queda inerte */
  onPress?: () => void;
};

// Acceso de la cuadrícula de Gestión
function Tile({ icon: Icon, label, badge = 0, locked = false, helper, onPress }: TileProps) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.tile, locked && styles.tileLocked]}
    >
      <View style={[styles.tileIcon, locked && styles.tileIconLocked]}>
        <Icon size={18} color={locked ? colors.text.muted : colors.text.onTint} />
      </View>
      <Text variant="body" weight="medium" color={locked ? colors.text.secondary : colors.text.primary}>
        {label}
      </Text>
      {helper ? (
        <Text variant="micro" color={colors.text.muted}>
          {helper}
        </Text>
      ) : null}
      {badge > 0 ? (
        <View style={styles.tileBadge}>
          <Text variant="micro" weight="semibold" color={colors.text.onBrand}>
            {badge > 9 ? '9+' : badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const SCREEN_X = spacing.screenX * 1.5;
const CIRCLE = 36;
// Tramo de scroll en que el encabezado compacto aparece, y cuánto se desliza al hacerlo
const COMPACT_FADE = 48;
const COMPACT_SLIDE = 10;

const createStyles = ({ colors, shadows }: Theme) =>
  StyleSheet.create({
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { paddingBottom: 28 },
    flex: { flex: 1 },
    shrink: { flexShrink: 1 },
    pressed: { opacity: 0.7 },

    // Banda curva protagonista (prop-design-tokens: Nivel 2, Gestión de Contrato)
    band: {
      backgroundColor: colors.brand[500],
      paddingHorizontal: SCREEN_X,
      paddingBottom: 22,
      borderBottomLeftRadius: 22,
      borderBottomRightRadius: 22,
      gap: 16,
    },
    compact: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      paddingHorizontal: SCREEN_X,
      paddingBottom: 14,
      backgroundColor: colors.brand[500],
      borderBottomLeftRadius: 22,
      borderBottomRightRadius: 22,
      boxShadow: shadows.floatingBar,
    },
    compactRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    // Espacio extra para que la barra de acciones flote sobre el borde
    bandWithBar: { paddingBottom: 40 },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    circle: {
      width: CIRCLE,
      height: CIRCLE,
      borderRadius: radii.circle,
      backgroundColor: colors.overlayOnBrand.medium,
      alignItems: 'center',
      justifyContent: 'center',
    },
    circleSpacer: { width: CIRCLE },
    person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    statusPill: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: radii.pill,
      backgroundColor: colors.overlayOnBrand.strong,
    },
    stats: { flexDirection: 'row', gap: 10 },
    stat: {
      flex: 1,
      gap: 2,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: radii.thumbnail,
      backgroundColor: colors.overlayOnBrand.subtle,
    },

    // Barra flotante de acciones sobre el borde de la banda
    actionBar: {
      flexDirection: 'row',
      marginTop: -22,
      marginHorizontal: SCREEN_X,
      padding: 6,
      borderRadius: 14,
      backgroundColor: colors.surface.card,
      boxShadow: shadows.floatingBar,
    },
    barAction: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 11 },
    barDivider: { width: 1, marginVertical: 8, backgroundColor: colors.border.default },

    body: { paddingHorizontal: SCREEN_X, paddingTop: 20, gap: 22 },
    section: { gap: 10 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    readOnly: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    addButton: {
      width: 28,
      height: 28,
      borderRadius: 9,
      backgroundColor: colors.brand[50],
      alignItems: 'center',
      justifyContent: 'center',
    },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    tile: {
      width: '48%',
      flexGrow: 1,
      gap: 8,
      padding: 14,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    // Función bloqueada (lockedFeatureCard en prop-design-tokens)
    tileLocked: { borderWidth: 0, backgroundColor: colors.surface.neutralChip },
    tileIcon: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: colors.brand[50],
      alignItems: 'center',
      justifyContent: 'center',
    },
    tileIconLocked: { backgroundColor: colors.surface.lockedIcon },
    tileBadge: {
      position: 'absolute',
      top: 10,
      right: 10,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: radii.circle,
      backgroundColor: colors.semantic.danger.solid,
      alignItems: 'center',
      justifyContent: 'center',
    },
    historyLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  });
