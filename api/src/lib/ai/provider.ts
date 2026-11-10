import { ApiError } from '../../middleware/errors.js';
import { env } from '../../env.js';
import { createGeminiProvider } from './gemini.js';
import type { SearchIntent } from './search-intent.js';

/**
 * Lo que necesita la búsqueda con IA de cualquier proveedor. Para cambiar de proveedor se
 * implementa esta interfaz y se devuelve desde `getAiProvider()`; ni las rutas ni la app cambian.
 */
export interface AiProvider {
  /** Convierte el texto libre del inquilino en filtros */
  interpretSearch(text: string): Promise<SearchIntent>;
}

export function getAiProvider(): AiProvider {
  if (!env.AI_API_KEY) {
    console.error('AI_API_KEY is not set in api/.env');
    throw new ApiError('AI_UNAVAILABLE', 503);
  }
  return createGeminiProvider(env.AI_API_KEY, env.AI_MODEL, env.AI_THINKING_LEVEL, env.AI_FALLBACK_MODEL);
}
