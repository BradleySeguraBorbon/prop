import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * Alto del teclado abierto (0 si está cerrado). En Android la app va de borde a
 * borde y la ventana no se achica con el teclado, así que KeyboardAvoidingView
 * no basta, y dentro de un Modal tampoco: se usa este alto como margen inferior.
 * En iOS se escucha el "will" para moverse junto con el teclado.
 */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);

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
