import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SelectField } from '@/components/ui';
import { translateError } from '@/lib/errors';

import type { CountryCode, Division } from '../divisions';
import { useDivisions } from '../hooks/useDivisions';

type LocationFieldsProps = {
  country: CountryCode;
  /** Una división por nivel; null en los que falta elegir */
  value: (Division | null)[];
  onChange: (value: (Division | null)[]) => void;
  /** Mensaje de error ya traducido */
  error?: string;
};

/**
 * Un selector por nivel del país (en Costa Rica: provincia, cantón y distrito).
 * Cada nivel se carga al elegir el anterior; cambiar uno limpia los siguientes.
 */
export function LocationFields({ country, value, onChange, error }: LocationFieldsProps) {
  return (
    <View style={styles.container}>
      {value.map((selected, index) => (
        <LevelSelect
          key={index}
          country={country}
          level={index + 1}
          // Primer nivel: raíz del país; los demás esperan a que se elija el anterior
          parentId={index === 0 ? null : (value[index - 1]?.id ?? undefined)}
          value={selected}
          // El error se muestra en el primer nivel incompleto
          error={error && !selected && value.slice(0, index).every(Boolean) ? error : undefined}
          onChange={(division) => onChange([...value.slice(0, index), division, ...value.slice(index + 1).map(() => null)])}
        />
      ))}
    </View>
  );
}

type LevelSelectProps = {
  country: CountryCode;
  level: number;
  parentId: string | null | undefined;
  value: Division | null;
  error?: string;
  onChange: (division: Division) => void;
};

function LevelSelect({ country, level, parentId, value, error, onChange }: LevelSelectProps) {
  const { t } = useTranslation('properties');
  const { options, isLoading, error: loadError } = useDivisions(country, parentId);
  const label = t(`location.levels.${country}.${level}` as 'location.levels.CR.1');

  return (
    <SelectField
      label={label}
      placeholder={t('location.choose', { level: label.toLowerCase() })}
      options={options.map((division) => ({ value: division.id, label: division.name }))}
      value={value?.id ?? null}
      onChange={(id) => {
        const division = options.find((option) => option.id === id);
        if (division) onChange(division);
      }}
      disabled={parentId === undefined || (!isLoading && options.length === 0)}
      isLoading={isLoading}
      error={loadError ? translateError(loadError) : error}
    />
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
});
