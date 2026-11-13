import { supabase } from '@/lib/supabase';

const apiUrl = process.env.EXPO_PUBLIC_API_URL;

type Query = Record<string, string | number | boolean | null | undefined>;

type ApiFetchOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  query?: Query;
  body?: unknown;
};

/**
 * Error de la API con la misma forma que los de la base (código en `message`,
 * datos en `details`), así se traduce con `translateError`.
 */
export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly details: string | null = null,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

/**
 * Llama a la API de Express con el access token de la sesión de Supabase,
 * la única autenticación del proyecto (ver README raíz).
 */
export async function apiFetch<T>(path: string, { method = 'GET', query, body }: ApiFetchOptions = {}): Promise<T> {
  if (!apiUrl) {
    throw new Error('Missing EXPO_PUBLIC_API_URL in app/.env');
  }

  const url = new URL(path, apiUrl);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (data.session) {
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError('NETWORK');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const code = typeof payload?.code === 'string' ? payload.code : 'INTERNAL';
    const details = typeof payload?.details === 'string' ? payload.details : null;
    throw new ApiRequestError(code, details, response.status);
  }

  return payload as T;
}
