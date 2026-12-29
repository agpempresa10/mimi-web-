import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { borrarToken, guardarToken, leerToken } from './sesion-token';

export interface Usuario {
  id: number; nombre: string; apellidos: string | null; email: string; telefono: string | null;
  marketing: boolean; rol: string; creadoEn: string;
}
export interface Sesion { token: string; usuario: Usuario; }
export interface DireccionCuenta {
  id: number; nombre: string; direccion: string; cp: string; ciudad: string; provincia: string;
  telefono: string | null; principal: boolean;
}
export type DireccionForm = Omit<DireccionCuenta, 'id'>;
export interface LineaPedido {
  productoId: number; nombre: string; color: string; talla: string; cantidad: number;
  precioUnidad: number; imagen: string | null;
}
export interface PedidoCuenta {
  referencia: string; fecha: string; estado: string; subtotal: number; envio: number; total: number;
  lineas: LineaPedido[];
}
export interface RegistroForm {
  nombre: string; apellidos: string; email: string; password: string; telefono: string;
  marketing: boolean; aceptaPrivacidad: boolean;
}
export interface ResumenAdmin { usuarios: number; usuariasNuevasSemana: number; pedidos: number; pedidosPorEnviar: number; ventas: number; }
export interface UsuarioAdmin {
  id: number; nombre: string; apellidos: string | null; email: string; telefono: string | null;
  marketing: boolean; rol: string; creadoEn: string; pedidos: number;
}
export interface PedidoAdmin {
  referencia: string; fecha: string; estado: string; subtotal: number; envio: number; total: number;
  clienteNombre: string | null; clienteEmail: string | null; lineas: LineaPedido[];
}
export const ESTADOS_PEDIDO = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'] as const;
export type VistaAcceso = 'login' | 'registro' | 'recuperar';

/** Cuenta de la clienta: registro, inicio de sesión y gestión de sus datos. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private api = `${environment.apiUrl}/api`;

  usuario = signal<Usuario | null>(null);
  /** Ventana de acceso abierta (null = cerrada). */
  ventana = signal<VistaAcceso | null>(null);
  esAdmin = computed(() => this.usuario()?.rol === 'ADMIN');
  inicial = computed(() => (this.usuario()?.nombre ?? '?').trim().charAt(0).toUpperCase());
  /** Página a la que ir al iniciar sesión (cuando se intentó entrar a una zona privada). */
  private destino: string | null = null;
  /** Se resuelve cuando ya se sabe si hay sesión iniciada. */
  listo: Promise<void> = this.restaurar();

  private async restaurar(): Promise<void> {
    if (!leerToken()) return;
    try {
      this.usuario.set(await firstValueFrom(this.http.get<Usuario>(`${this.api}/cuenta`)));
    } catch (e) {
      // 401 = sesión caducada. Sin conexión se conserva el token y se reintenta al recargar.
      if (e instanceof HttpErrorResponse && e.status === 401) borrarToken();
    }
  }

  abrir(vista: VistaAcceso = 'login', destino: string | null = null) {
    this.destino = destino;
    this.ventana.set(vista);
  }

  cerrar() {
    this.ventana.set(null);
    this.destino = null;
  }

  async registro(f: RegistroForm): Promise<void> {
    this.iniciar(await firstValueFrom(this.http.post<Sesion>(`${this.api}/auth/registro`, f)));
  }

  async login(email: string, password: string): Promise<void> {
    this.iniciar(await firstValueFrom(this.http.post<Sesion>(`${this.api}/auth/login`, { email, password })));
  }

  async logout(): Promise<void> {
    try { await firstValueFrom(this.http.post<void>(`${this.api}/auth/logout`, {})); } catch { /* da igual */ }
    borrarToken();
    this.usuario.set(null);
    if (this.router.url.startsWith('/cuenta') || this.router.url.startsWith('/admin')) await this.router.navigateByUrl('/');
  }

  private iniciar(s: Sesion) {
    guardarToken(s.token);
    this.usuario.set(s.usuario);
    const destino = this.destino;
    this.cerrar();
    if (destino) this.router.navigateByUrl(destino);
  }

  async recuperar(email: string): Promise<string> {
    return (await firstValueFrom(this.http.post<{ mensaje: string }>(`${this.api}/auth/recuperar`, { email }))).mensaje;
  }

  async restablecer(token: string, password: string): Promise<string> {
    return (await firstValueFrom(this.http.post<{ mensaje: string }>(`${this.api}/auth/restablecer`, { token, password }))).mensaje;
  }

  async guardarPerfil(d: { nombre: string; apellidos: string; telefono: string; marketing: boolean }): Promise<void> {
    this.usuario.set(await firstValueFrom(this.http.put<Usuario>(`${this.api}/cuenta`, d)));
  }

  async cambiarPassword(actual: string, nueva: string): Promise<void> {
    const s = await firstValueFrom(this.http.put<Sesion>(`${this.api}/cuenta/password`, { actual, nueva }));
    guardarToken(s.token);
    this.usuario.set(s.usuario);
  }

  async darDeBaja(password: string): Promise<void> {
    await firstValueFrom(this.http.post<void>(`${this.api}/cuenta/baja`, { password }));
    borrarToken();
    this.usuario.set(null);
    await this.router.navigateByUrl('/');
  }

  direcciones() { return firstValueFrom(this.http.get<DireccionCuenta[]>(`${this.api}/cuenta/direcciones`)); }
  crearDireccion(d: DireccionForm) { return firstValueFrom(this.http.post<DireccionCuenta>(`${this.api}/cuenta/direcciones`, d)); }
  editarDireccion(id: number, d: DireccionForm) { return firstValueFrom(this.http.put<DireccionCuenta>(`${this.api}/cuenta/direcciones/${id}`, d)); }
  borrarDireccion(id: number) { return firstValueFrom(this.http.delete<void>(`${this.api}/cuenta/direcciones/${id}`)); }
  pedidos() { return firstValueFrom(this.http.get<PedidoCuenta[]>(`${this.api}/cuenta/pedidos`)); }

  // ----- administración -----
  adminResumen() { return firstValueFrom(this.http.get<ResumenAdmin>(`${this.api}/admin/resumen`)); }
  adminUsuarios(q = '') { return firstValueFrom(this.http.get<UsuarioAdmin[]>(`${this.api}/admin/usuarios`, { params: q ? { q } : {} })); }
  adminRol(id: number, rol: string) { return firstValueFrom(this.http.put<void>(`${this.api}/admin/usuarios/${id}/rol`, { rol })); }
  adminEliminarUsuario(id: number) { return firstValueFrom(this.http.delete<void>(`${this.api}/admin/usuarios/${id}`)); }
  adminPedidos() { return firstValueFrom(this.http.get<PedidoAdmin[]>(`${this.api}/admin/pedidos`)); }
  adminEstado(ref: string, estado: string) { return firstValueFrom(this.http.put<void>(`${this.api}/admin/pedidos/${encodeURIComponent(ref)}/estado`, { estado })); }
}

/** Texto de error listo para enseñar a la clienta. */
export function mensajeError(e: unknown, defecto = 'No se ha podido completar la operación. Inténtalo de nuevo.'): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'No hay conexión con el servidor. Inténtalo de nuevo en unos minutos.';
    const m = (e.error as { error?: string } | null)?.error;
    if (m) return m;
    if (e.status === 401) return 'Tu sesión ha caducado. Vuelve a iniciar sesión.';
  }
  return defecto;
}
