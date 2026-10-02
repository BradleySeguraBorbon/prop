import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Sheet, Text } from '@/components/ui';
import { translateError } from '@/lib/errors';
import { useStyles, useTheme, type Theme } from '@/theme';

import { endContract, type ContractDetail } from '../api';

type ContractMenuSheetProps = {
  visible: boolean;
  contract: ContractDetail['contract'];
  onClose: () => void;
  onChanged: () => void;
};

type Option = { key: string; label: string; destructive?: boolean; onPress: () => void };

/**
 * Menú ⋮ del contrato. Activo: finalizar (la propiedad pasa a pausada).
 * Terminado: reactivar, que envía una solicitud al inquilino.
 */
export function ContractMenuSheet({ visible, contract, onClose, onChanged }: ContractMenuSheetProps) {
  const { t } = useTranslation('contracts');
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [error, setError] = useState<string | null>(null);

  function confirmEnd() {
    Alert.alert(t('end.finishConfirm.title'), t('end.finishConfirm.message'), [
      { text: t('end.keep'), style: 'cancel' },
      {
        text: t('end.finishConfirm.confirm'),
        style: 'destructive',
        onPress: async () => {
          setError(null);
          try {
            await endContract(contract.id);
            onChanged();
          } catch (reason) {
            setError(translateError(reason));
          }
        },
      },
    ]);
  }

  const options: Option[] =
    contract.status === 'activo'
      ? [{ key: 'finish', label: t('end.finish'), destructive: true, onPress: confirmEnd }]
      : [
          {
            key: 'reactivate',
            label: t('end.reactivate'),
            onPress: () => {
              onClose();
              router.push({ pathname: '/contracts/[id]/reactivate', params: { id: contract.id } });
            },
          },
        ];

  return (
    <Sheet visible={visible} title={t('end.menuTitle')} onClose={onClose}>
      <View>
        {options.map((option) => (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            onPress={option.onPress}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}
          >
            <Text variant="bodyLarge" color={option.destructive ? colors.semantic.danger.solid : colors.text.primary}>
              {option.label}
            </Text>
          </Pressable>
        ))}
        {error ? (
          <Text variant="body" color={colors.semantic.danger.solid} accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    option: {
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.default,
    },
    pressed: { opacity: 0.7 },
    error: { marginTop: 10 },
  });
