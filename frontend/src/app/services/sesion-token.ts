/** Token de sesión guardado en el navegador (localStorage). Se usa también en el interceptor HTTP. */
const CLAVE = 'mimi_sesion';

export function leerToken(): string | null {
  try { return localStorage.getItem(CLAVE); } catch { return null; }
}
export function guardarToken(token: string): void {
  try { localStorage.setItem(CLAVE, token); } catch { /* modo privado: la sesión dura hasta cerrar la pestaña */ }
}
export function borrarToken(): void {
  try { localStorage.removeItem(CLAVE); } catch { /* nada */ }
}
