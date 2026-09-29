import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

/**
 * Fotos de propiedades en el bucket público property-photos/{property_id}/{archivo}.
 * Se redimensionan y comprimen al elegirlas: una foto de teléfono pasa de
 * 3–5 MB a unos 100–400 KB, lo que ahorra almacenamiento y tráfico de Supabase.
 * Cada foto se guarda además en miniatura ({archivo}-thumb.jpg), que es la que
 * descargan las listas; el detalle usa la original.
 */
const BUCKET = 'property-photos';
const MAX_WIDTH = 1600;
const QUALITY = 0.7;
const THUMB_WIDTH = 480;
const THUMB_QUALITY = 0.6;
const THUMB_SUFFIX = '-thumb.jpg';

async function resize(uri: string, width: number, maxWidth: number, quality: number): Promise<string> {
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

  return Promise.all(result.assets.slice(0, limit).map((asset) => resize(asset.uri, asset.width, MAX_WIDTH, QUALITY)));
}

async function upload(path: string, uri: string) {
  const bytes = await new File(uri).arrayBuffer();
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
  if (error) throw error;
}

/**
 * Sube una foto local y su miniatura a la carpeta de la propiedad; devuelve la
 * URL pública de la original. Si solo falla la miniatura, las listas usan la original.
 */
export async function uploadPropertyPhoto(propertyId: string, uri: string): Promise<string> {
  const base = `${propertyId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  // La foto ya viene comprimida (1600 px como máximo): se reduce al ancho de la miniatura
  const thumbnail = resize(uri, Number.MAX_SAFE_INTEGER, THUMB_WIDTH, THUMB_QUALITY);

  await upload(`${base}.jpg`, uri);
  await thumbnail.then((thumbUri) => upload(`${base}${THUMB_SUFFIX}`, thumbUri)).catch(() => undefined);
  return supabase.storage.from(BUCKET).getPublicUrl(`${base}.jpg`).data.publicUrl;
}

/** URL de la miniatura de una foto guardada */
export function thumbnailUrl(url: string): string {
  return url.replace(/\.jpg$/, THUMB_SUFFIX);
}

/** Borra el archivo de una foto y su miniatura a partir de su URL pública; un fallo no bloquea el guardado */
export async function removePropertyPhotoFile(url: string): Promise<void> {
  const marker = `/${BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return;
  const path = decodeURIComponent(url.slice(index + marker.length));
  await supabase.storage.from(BUCKET).remove([path, path.replace(/\.jpg$/, THUMB_SUFFIX)]);
}
