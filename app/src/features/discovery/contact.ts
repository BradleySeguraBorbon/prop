import type { ComponentType } from 'react';
import { Linking } from 'react-native';

import { IconBrandWhatsapp, IconMail } from '@/components/ui';

type IconComponent = ComponentType<{ size?: number; color?: string }>;

/**
 * Canal para contactar al dueño (la app no tiene chat). Agregar uno es agregar
 * una entrada en buildContactChannels; el modal no cambia.
 */
export type ContactChannel = {
  key: 'whatsapp' | 'email';
  icon: IconComponent;
  /** Dato visible: el teléfono o el correo */
  value: string;
  url: string;
};

type OwnerContact = { phone: string | null; email: string | null };

/** Canales con dato: uno sin teléfono o sin correo no se muestra */
export function buildContactChannels({ phone, email }: OwnerContact): ContactChannel[] {
  const channels: ContactChannel[] = [];
  const digits = phone?.replace(/\D/g, '');

  if (phone && digits) {
    // wa.me pide el número completo, con código de país y sin símbolos
    channels.push({ key: 'whatsapp', icon: IconBrandWhatsapp, value: phone, url: `https://wa.me/${digits}` });
  }
  if (email) {
    channels.push({ key: 'email', icon: IconMail, value: email, url: `mailto:${email}` });
  }
  return channels;
}

/** Abre el canal en su app (WhatsApp, correo). Devuelve false si el teléfono no pudo abrirlo. */
export async function openContactChannel(channel: ContactChannel): Promise<boolean> {
  try {
    await Linking.openURL(channel.url);
    return true;
  } catch {
    return false;
  }
}
