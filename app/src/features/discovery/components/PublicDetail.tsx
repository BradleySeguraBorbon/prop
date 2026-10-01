import { useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Button, IconHome, IconMapPin, IconUsers, LocationPreview, Text } from '@/components/ui';
import { PhotoCarousel } from '@/features/properties/components/PhotoCarousel';
import { fullName } from '@/features/properties/summary';
import { useFormatters } from '@/lib/format';
import { radii, spacing, useStyles, useTheme, type Theme } from '@/theme';

import type { PublicProperty } from '../api';
import { buildContactChannels } from '../contact';
import { ContactSheet } from './ContactSheet';
import { SaveButton } from './SaveButton';

type PublicDetailProps = {
  property: PublicProperty;
  photos: string[];
  ownerEmail: string | null;
};

// Detalle público (mockup prop_detalle_propiedad): lo que ve quien busca alquilar
export function PublicDetail({ property, photos, ownerEmail }: PublicDetailProps) {
  const { t } = useTranslation('discovery');
  const { t: tProperties } = useTranslation('properties');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const format = useFormatters();
  const insets = useSafeAreaInsets();
  const [expanded, setExpanded] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const { location, owner } = property;
  // Distrito y cantón; si coinciden (ej. solo hay cantón), una sola vez
  const place = [...new Set([location?.locality, location?.admin_area_2].filter(Boolean))].join(', ');
  const coordinate =
    location?.latitude != null && location.longitude != null
      ? { latitude: location.latitude, longitude: location.longitude }
      : null;
  const channels = buildContactChannels({ phone: owner?.phone ?? null, email: ownerEmail });
  const price = format.currency(property.monthly_price);

  return (
    <View style={styles.fill}>
      <ScrollView>
        <View>
          <PhotoCarousel photos={photos} />
          <View style={styles.save}>
            <SaveButton propertyId={property.id} size={20} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.heading}>
            <View style={[styles.fill, styles.titleBlock]}>
              <Text variant="h1">{property.title}</Text>
              {place ? (
                <View style={styles.inline}>
                  <IconMapPin size={16} color={colors.text.secondary} />
                  <Text variant="body" color={colors.text.secondary}>
                    {place}
                  </Text>
                </View>
              ) : null}
            </View>
            <View style={styles.price}>
              <Text variant="h2" color={colors.brand[700]}>
                {price}
              </Text>
              <Text variant="bodySmall" color={colors.text.secondary}>
                {t('detail.perMonth')}
              </Text>
            </View>
          </View>

          <View style={styles.inline}>
            <AttributeChip icon={IconUsers} label={tProperties('form.people', { count: property.capacity })} />
            <AttributeChip icon={IconHome} label={tProperties(`types.${property.type}`)} />
          </View>

          {owner ? (
            <View style={styles.owner}>
              <Avatar name={owner.name} lastName={owner.last_name} size={44} />
              <View style={styles.fill}>
                <Text variant="bodyLarge" weight="semibold">
                  {fullName(owner)}
                </Text>
                <Text variant="bodySmall" color={colors.text.secondary}>
                  {t('detail.owner')}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {property.description ? (
          <View style={styles.section}>
            <Text variant="sectionTitle" weight="semibold">
              {t('detail.description')}
            </Text>
            <Text variant="body" color={colors.text.secondary} numberOfLines={expanded ? undefined : 4}>
              {property.description}
            </Text>
            <Text variant="body" weight="medium" color={colors.text.link} onPress={() => setExpanded((value) => !value)}>
              {expanded ? tProperties('detail.showLess') : tProperties('detail.showMore')}
            </Text>
          </View>
        ) : null}

        {coordinate ? (
          <View style={[styles.section, styles.last]}>
            <Text variant="sectionTitle" weight="semibold">
              {t('detail.location')}
            </Text>
            <LocationPreview coordinate={coordinate} />
          </View>
        ) : (
          <View style={styles.last} />
        )}
      </ScrollView>

      {/* Barra fija: precio y contacto */}
      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        <Text variant="h2" color={colors.brand[700]}>
          {price}
          <Text variant="bodySmall" color={colors.text.secondary}>
            {tProperties('detail.perMonth')}
          </Text>
        </Text>
        <Button label={t('detail.contact')} onPress={() => setContactOpen(true)} style={styles.fill} />
      </View>

      <ContactSheet
        visible={contactOpen}
        ownerName={owner?.name ?? ''}
        channels={channels}
        onClose={() => setContactOpen(false)}
      />
    </View>
  );
}

type IconComponent = ComponentType<{ size?: number; color?: string }>;

// Atributo de la propiedad (personas, tipo), con ícono y en tono de marca
function AttributeChip({ icon: Icon, label }: { icon: IconComponent; label: string }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View style={styles.chip}>
      <Icon size={14} color={colors.brand[700]} />
      <Text variant="bodySmall" color={colors.brand[700]}>
        {label}
      </Text>
    </View>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    fill: { flex: 1 },
    section: { paddingHorizontal: spacing.screenX * 1.5, paddingTop: 18, gap: 12 },
    last: { paddingBottom: 24 },
    save: { position: 'absolute', top: 12, right: 16 },
    heading: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    titleBlock: { gap: 4 },
    price: { alignItems: 'flex-end' },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: radii.pill,
      backgroundColor: colors.brand[50],
    },
    owner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      borderRadius: radii.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      paddingHorizontal: spacing.screenX * 1.5,
      paddingTop: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.default,
      backgroundColor: colors.surface.card,
    },
  });
