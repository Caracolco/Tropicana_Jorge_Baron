/*
 * Configuración de despliegue. Es el ÚNICO archivo que cambia entre ambientes.
 * Sin API_BASE (o sin política y bases publicadas) el juego funciona en MODO PRÁCTICA:
 * solo pide alias, no recoge datos personales y no participa por el premio.
 * Nunca poner secretos aquí: este archivo es público.
 */
window.AGUINALDOS_CONFIG = {
  CAMPAIGN_ID: 'tropicana-aguinaldos-2026',

  // API de PRISA Audience (Cloudflare Worker), p. ej. 'https://juego.tropicana.fm' si comparte dominio.
  API_BASE: '',

  // Señal EN VIVO de Tropicana Bogotá (StreamTheWorld / Triton). PENDIENTE confirmar el montaje oficial,
  // p. ej. 'https://playerservices.streamtheworld.com/api/livestream-redirect/<MONTAJE>'.
  // Vacío = el juego no tiene música de fondo (solo efectos).
  RADIO_URL: '',

  // Textos legales publicados (obligatorios para activar el registro con cédula).
  PRIVACY_URL: '',      // Política de tratamiento de datos personales (Ley 1581 de 2012)
  TERMS_URL: '',        // Términos y condiciones / reglamento del concurso
  POLICY_VERSION: '',   // Versión de los textos aceptados, p. ej. '2026-12-01'

  // Cloudflare Turnstile (anti-bots, gratuito). Vacío = desactivado.
  TURNSTILE_SITEKEY: '',

  PRIZE: 'Viaje al Amazonas para 4 personas'
};
