// Worker que mantiene despierto el back de Render (plan gratis).
// ACTIVO = "si"  -> visita el back en cada ejecución (cada 5 minutos)
// ACTIVO = "no"  -> no hace nada y Render lo duerme a los 15 minutos
export default {
  async scheduled(controller, env, ctx) {
    if (env.ACTIVO !== 'si') {
      console.log('keepalive apagado');
      return;
    }
    try {
      const r = await fetch(env.BACK_URL, { signal: AbortSignal.timeout(90000) });
      console.log('back responde', r.status);
    } catch (e) {
      console.log('el back no respondió (puede estar despertando):', String(e));
    }
  },
};
