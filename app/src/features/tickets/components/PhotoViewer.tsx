import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconX } from '@/components/ui';
import { radii, useTheme } from '@/theme';

// Una foto del ticket a pantalla completa, sobre fondo oscuro; se cierra con la X o con atrás
export function PhotoViewer({ url, onClose }: { url: string | null; onClose: () => void }) {
  const { t } = useTranslation('tickets');
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={url !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: colors.brand[900] }]}>
        {url ? <Image source={url} style={StyleSheet.absoluteFill} contentFit="contain" /> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('detail.closePhoto')}
          hitSlop={10}
          onPress={onClose}
          style={[styles.close, { top: insets.top + 12, backgroundColor: colors.overlayOnPhoto }]}
        >
          <IconX size={20} color={colors.text.onBrand} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  close: {
    position: 'absolute',
    right: 16,
    width: 38,
    height: 38,
    borderRadius: radii.circle,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
