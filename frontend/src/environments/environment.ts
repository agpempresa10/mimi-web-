export const environment = {
  /**
   * URL del backend. Vacío = mismo dominio que la web (en local, `npm start` redirige /api
   * al backend del puerto 8090 con proxy.conf.js). Si publicas el backend en otro
   * dominio, pon aquí su URL, p. ej. 'https://api.mimimoda.es'.
   */
  apiUrl: '',
  // Número de WhatsApp de la tienda con prefijo, sin espacios ni "+".
  // Si se deja vacío, el botón flotante abre los mensajes de Instagram.
  whatsapp: '34608621647',
  instagram: 'mimi_modaycomplementos',
};
