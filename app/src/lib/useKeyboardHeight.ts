import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Alto del teclado abierto (0 si está cerrado). En Android la app va de borde a
 * borde y la ventana no se achica con el teclado, así que KeyboardAvoidingView
 * no basta, y dentro de un Modal tampoco: se usa este alto como margen inferior.
 * En iOS se escucha el "will" para moverse junto con el teclado.
 * En Android, React Native reporta el alto sin la barra de navegación del sistema,
 * pero el teclado también la cubre: se suma, para que sea lo que tapa desde el borde.
 */
export function useKeyboardHeight(): number {
  const [reported, setHeight] = useState(0);
  const { bottom } = useSafeAreaInsets();
  const height = reported > 0 && Platform.OS === 'android' ? reported + bottom : reported;

  useEffect(() => {
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(show, (event) => setHeight(event.endCoordinates.height));
    const hideSub = Keyboard.addListener(hide, () => setHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return height;
}
