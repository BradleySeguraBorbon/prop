import type { LocationInput, PropertyInput } from './api';
import { COUNTRY_LEVELS, DEFAULT_COUNTRY, type Division } from './divisions';
import { parseAmount, type PropertyForm } from './schemas';

// Conversión entre los valores del formulario y los datos que se guardan

export const EMPTY_PROPERTY_FORM: PropertyForm = {
  photos: [],
  title: '',
  description: '',
  type: 'apartamento',
  capacity: 2,
  monthlyPrice: '',
  divisions: Array.from({ length: COUNTRY_LEVELS[DEFAULT_COUNTRY] }, () => null),
  addressLine: '',
  coordinate: null,
  published: true,
};

export function toPropertyInput(values: PropertyForm): PropertyInput {
  return {
    title: values.title.trim(),
    description: values.description.trim() || null,
    type: values.type,
    capacity: values.capacity,
    monthlyPrice: parseAmount(values.monthlyPrice),
  };
}

export function toLocationInput(values: PropertyForm): LocationInput {
  return {
    country: DEFAULT_COUNTRY,
    // El esquema ya validó que no falte ninguna
    divisions: values.divisions.filter((division): division is Division => division !== null),
    addressLine: values.addressLine.trim() || null,
    coordinate: values.coordinate,
  };
}

/** Monto guardado → texto del campo, con separador de miles ("285 000") */
export function formatAmountInput(amount: number): string {
  return String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
