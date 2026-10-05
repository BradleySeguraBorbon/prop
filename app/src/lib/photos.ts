import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Fotos elegidas en el teléfono, redimensionadas y comprimidas antes de subirlas:
 * una foto de teléfono pasa de 3–5 MB a unos 100–400 KB, lo que ahorra
 * almacenamiento y tráfico de Supabase. Las usan propiedades y tickets.
 */
export const PHOTO_MAX_WIDTH = 1600;
export const PHOTO_QUALITY = 0.7;

/** Reduce una imagen local al ancho máximo (si lo supera) y la guarda en JPEG; devuelve la uri nueva */
export async function resizePhoto(uri: string, width: number, maxWidth: number, quality: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (width > maxWidth) context.resize({ width: maxWidth, height: null });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: quality, format: SaveFormat.JPEG });
  return saved.uri;
}

/** Abre la galería y devuelve las fotos elegidas ya comprimidas (uris locales), en orden */
export async function pickPhotos(limit: number): Promise<string[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    orderedSelection: true,
    quality: 1,
  });
  if (result.canceled) return [];

  return Promise.all(
    result.assets.slice(0, limit).map((asset) => resizePhoto(asset.uri, asset.width, PHOTO_MAX_WIDTH, PHOTO_QUALITY)),
  );
}
