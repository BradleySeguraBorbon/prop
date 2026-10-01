import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, ChipSelect, Sheet, Stepper, TextField } from '@/components/ui';
import { LocationFields } from '@/features/properties/components/LocationFields';
import { DEFAULT_COUNTRY } from '@/features/properties/divisions';

import { EMPTY_FILTERS, PROPERTY_TYPES, type FilterKey, type PropertyType, type SearchFilters } from '../search';

type FilterSheetProps = {
  /** Filtro abierto, o null con la hoja cerrada */
  filterKey: FilterKey | null;
  filters: SearchFilters;
  onApply: (filters: SearchFilters) => void;
  onClose: () => void;
};

// Hoja de un filtro: se edita un borrador y se aplica al confirmar
export function FilterSheet({ filterKey, filters, onApply, onClose }: FilterSheetProps) {
  const { t } = useTranslation('discovery');

  return (
    <Sheet visible={filterKey !== null} title={filterKey ? t(`filters.${filterKey}.title`) : ''} onClose={onClose}>
      {/* La key reinicia el borrador cada vez que se abre */}
      {filterKey ? (
        <FilterForm key={filterKey} filterKey={filterKey} filters={filters} onApply={onApply} />
      ) : null}
    </Sheet>
  );
}

type FilterFormProps = {
  filterKey: FilterKey;
  filters: SearchFilters;
  onApply: (filters: SearchFilters) => void;
};

function FilterForm({ filterKey, filters, onApply }: FilterFormProps) {
  const { t } = useTranslation('discovery');
  const { t: tProperties } = useTranslation('properties');
  const [draft, setDraft] = useState(filters);
  // Los precios se editan como texto y se convierten al aplicar
  const [minPrice, setMinPrice] = useState(filters.minPrice?.toString() ?? '');
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice?.toString() ?? '');

  const toAmount = (text: string) => {
    const digits = text.replace(/\D/g, '');
    return digits ? Number(digits) : null;
  };

  function apply() {
    onApply(filterKey === 'price' ? { ...draft, minPrice: toAmount(minPrice), maxPrice: toAmount(maxPrice) } : draft);
  }

  // Limpiar solo este filtro
  function clear() {
    const empty = {
      zone: { zone: EMPTY_FILTERS.zone },
      price: { minPrice: null, maxPrice: null },
      type: { type: null },
      capacity: { minCapacity: null },
    }[filterKey];
    onApply({ ...filters, ...empty });
  }

  return (
    <View style={styles.body}>
      {filterKey === 'zone' ? (
        <LocationFields country={DEFAULT_COUNTRY} value={draft.zone} onChange={(zone) => setDraft({ ...draft, zone })} />
      ) : null}

      {filterKey === 'price' ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField
              label={t('filters.price.min')}
              prefix="₡"
              keyboardType="number-pad"
              value={minPrice}
              onChangeText={setMinPrice}
            />
          </View>
          <View style={styles.flex}>
            <TextField
              label={t('filters.price.max')}
              prefix="₡"
              keyboardType="number-pad"
              value={maxPrice}
              onChangeText={setMaxPrice}
            />
          </View>
        </View>
      ) : null}

      {filterKey === 'type' ? (
        <ChipSelect<PropertyType | 'all'>
          label={t('filters.type.title')}
          options={[
            { value: 'all', label: t('filters.type.all') },
            ...PROPERTY_TYPES.map((type) => ({ value: type, label: tProperties(`types.${type}`) })),
          ]}
          value={draft.type ?? 'all'}
          onChange={(type) => setDraft({ ...draft, type: type === 'all' ? null : type })}
        />
      ) : null}

      {filterKey === 'capacity' ? (
        <Stepper
          label={t('filters.capacity.title')}
          value={draft.minCapacity ?? 1}
          valueLabel={t('filters.capacity.value', { count: draft.minCapacity ?? 1 })}
          min={1}
          max={10}
          // Una persona es el mínimo posible: equivale a no filtrar
          onChange={(count) => setDraft({ ...draft, minCapacity: count > 1 ? count : null })}
        />
      ) : null}

      <View style={styles.row}>
        <Button label={t('filters.clear')} variant="secondary" onPress={clear} style={styles.flex} />
        <Button label={t('filters.apply')} onPress={apply} style={styles.flex} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 16, paddingTop: 4 },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
});
