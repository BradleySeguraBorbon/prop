import { Tabs } from 'expo-router';
import type { ComponentType } from 'react';
import { Text as RNText, type ColorValue } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconBell, IconBuilding, IconFileText, IconHeart, IconHome, IconUser } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useActiveContract } from '@/features/contracts/ActiveContractProvider';
import { UnreadNotificationsProvider, useUnreadNotifications } from '@/features/notifications/UnreadNotificationsProvider';
import { fontSizes, fonts, useTheme } from '@/theme';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

function tabIcon(Icon: IconComponent) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Icon size={24} color={typeof color === 'string' ? color : undefined} />;
  };
}

/**
 * Pestañas por rol (ver docs/app/architecture.md, "Navigation by role"):
 *   Propietario y gestor: Inicio · Propiedades · Notificaciones · Perfil
 *   Inquilino con contrato activo: Inicio · Contrato · Notificaciones · Perfil
 *   Inquilino sin contrato: Inicio · Guardados · Notificaciones · Perfil
 * Todas las rutas existen siempre; las que no corresponden se ocultan con href: null.
 * Notificaciones lleva el número de no leídas, que se vuelve a contar al cambiar de pestaña.
 */
export default function TabsLayout() {
  return (
    <UnreadNotificationsProvider>
      <RoleTabs />
    </UnreadNotificationsProvider>
  );
}

function RoleTabs() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { contract, isLoading } = useActiveContract();
  const { unread, refresh } = useUnreadNotifications();

  const managesProperties = profile?.role === 'propietario' || profile?.role === 'gestor';
  const isTenant = profile?.role === 'inquilino';
  const visibleIf = (visible: boolean) => (visible ? {} : { href: null });

  // Recién iniciada la sesión el splash ya no está: se espera el contrato para no cambiar la barra a la vista
  if (isLoading) return null;

  return (
    <Tabs
      screenListeners={{ focus: refresh }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand[500],
        tabBarInactiveTintColor: colors.text.muted,
        tabBarStyle: { backgroundColor: colors.surface.card, borderTopColor: colors.border.default },
        // Etiqueta propia para que una larga ("Notificaciones") se achique en vez de cortarse (QA-26)
        tabBarLabel: ({ color, children }) => (
          <RNText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{ color, fontFamily: fonts.body.medium, fontSize: fontSizes.caption, paddingHorizontal: 2 }}
          >
            {children}
          </RNText>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: tabIcon(IconHome) }} />
      <Tabs.Screen
        name="properties"
        options={{ title: t('tabs.properties'), tabBarIcon: tabIcon(IconBuilding), ...visibleIf(managesProperties) }}
      />
      <Tabs.Screen
        name="contract"
        options={{ title: t('tabs.contract'), tabBarIcon: tabIcon(IconFileText), ...visibleIf(isTenant && !!contract) }}
      />
      <Tabs.Screen
        name="saved"
        options={{ title: t('tabs.saved'), tabBarIcon: tabIcon(IconHeart), ...visibleIf(isTenant && !contract) }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('tabs.notifications'),
          tabBarIcon: tabIcon(IconBell),
          tabBarBadge: unread > 0 ? (unread > 9 ? '9+' : unread) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.semantic.danger.solid, fontFamily: fonts.body.semibold },
        }}
      />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: tabIcon(IconUser) }} />
    </Tabs>
  );
}
