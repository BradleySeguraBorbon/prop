import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/**
 * Fotos elegidas en el teléfono, redimensionadas y comprimidas antes de subirlas:
 * una foto de teléfono pasa de 3–5 MB a unos 100–400 KB, lo que ahorra
 * almacenamiento y tráfico de Supabase. Las usan propiedades, tickets y el perfil.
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

/**
 * Abre la cámara y devuelve la foto comprimida. `denied` si no hay permiso (y no se
 * puede volver a pedir desde la app), null si se cancela.
 */
export async function takePhoto(): Promise<string | 'denied' | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return 'denied';

  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  if (result.canceled) return null;

  const asset = result.assets[0];
  return resizePhoto(asset.uri, asset.width, PHOTO_MAX_WIDTH, PHOTO_QUALITY);
}

export const PROFILE_PHOTO_WIDTH = 512;

/** Una foto cuadrada (recortada en la galería) para el perfil, reducida a 512 px; null si se cancela */
export async function pickProfilePhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (result.canceled) return null;

  const asset = result.assets[0];
  return resizePhoto(asset.uri, asset.width, PROFILE_PHOTO_WIDTH, PHOTO_QUALITY);
}
