import { Image, type ImageStyle } from 'expo-image';
import { useState } from 'react';
import type { StyleProp } from 'react-native';

import { thumbnailUrl } from '../photos';

type PropertyImageProps = {
  /** URL pública de la foto original, o uri local de una foto sin guardar */
  url: string;
  style: StyleProp<ImageStyle>;
  /** Listas y miniaturas: descarga la versión pequeña en lugar de la original */
  thumbnail?: boolean;
};

/**
 * Foto de propiedad. Con `thumbnail` pide la miniatura y, si no existe (fotos
 * subidas antes de que hubiera miniaturas), cae a la original.
 * Sin `thumbnail`, la miniatura se muestra mientras baja la original, que pesa
 * varias veces más: casi siempre ya está en caché porque la mostró una lista.
 */
export function PropertyImage({ url, style, thumbnail = false }: PropertyImageProps) {
  const [thumbFailed, setThumbFailed] = useState(false);
  // Una uri local (foto recién elegida) no tiene miniatura en el bucket
  const isRemote = url.startsWith('http');
  const useThumb = thumbnail && !thumbFailed && isRemote;

  return (
    <Image
      source={useThumb ? thumbnailUrl(url) : url}
      placeholder={!thumbnail && isRemote ? thumbnailUrl(url) : undefined}
      placeholderContentFit="cover"
      style={style}
      contentFit="cover"
      cachePolicy="memory-disk"
      transition={150}
      onError={useThumb ? () => setThumbFailed(true) : undefined}
    />
  );
}
