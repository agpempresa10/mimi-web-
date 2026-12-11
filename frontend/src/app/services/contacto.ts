import { environment } from '../../environments/environment';

/** Enlace para escribir a la tienda: WhatsApp si hay número, si no, mensaje de Instagram. */
export function enlaceContacto(mensaje = 'Hola, tengo una consulta'): string {
  if (environment.whatsapp) {
    return 'https://wa.me/' + environment.whatsapp + '?text=' + encodeURIComponent(mensaje);
  }
  return 'https://ig.me/m/' + environment.instagram;
}

export const hayWhatsapp = !!environment.whatsapp;
