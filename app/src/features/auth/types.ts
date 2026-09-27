import type { Enums, Tables } from '@/types/database';

// Perfil del usuario en public.users (lo crea el trigger handle_new_user al registrarse)
export type Profile = Tables<'users'>;

export type UserRole = Enums<'user_role'>;
