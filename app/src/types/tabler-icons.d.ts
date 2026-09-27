// @tabler/icons-react-native declara tipos para cada ícono (exports "./*"), pero no los
// publica en el paquete. Esta declaración los cubre con el tipo Icon del paquete raíz.
declare module '@tabler/icons-react-native/*' {
  // Solo el tipo: no agrega código al bundle
  // eslint-disable-next-line no-restricted-imports
  import type { Icon } from '@tabler/icons-react-native';

  const icon: Icon;
  export default icon;
}
