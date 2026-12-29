import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Color { nombre: string; hex: string; }

export interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
  precioAntes: number | null;
  descripcion: string;
  colores: Color[];
  tallas: string[];
  nuevo: boolean;
  destacado: boolean;
  tonoA: string;
  tonoB: string;
  imagen: string | null;
  tipo: string | null;
  stock: number;
  /** Fotos subidas desde el panel (vacío en las prendas de ejemplo). */
  fotos?: string[];
  /** Unidades de cada color y talla. */
  variantes?: Variante[];
}

export interface Subfiltro { id: number; categoria: string; nombre: string; }

export interface Variante { color: string; talla: string; unidades: number; }

/** Unidades de un color y talla concretos (si la prenda no tiene variantes, el stock total). */
export function unidadesVariante(p: Producto, color: string | undefined, talla: string | undefined): number {
  if (!p.variantes?.length) return p.stock;
  return p.variantes.find(v => v.color === color && v.talla === talla)?.unidades ?? 0;
}

/** Las fotos subidas viven en el backend: les pone delante su dirección. */
export function conRuta<T extends Producto>(p: T): T {
  const abs = (u: string | null) => (u && u.startsWith('/api/') ? environment.apiUrl + u : u);
  return { ...p, imagen: abs(p.imagen), fotos: (p.fotos ?? []).map(f => abs(f) as string) };
}

export interface TiendaInfo {
  nombre: string;
  lema: string;
  ciudad: string;
  direccion: string;
  horario: string;
  whatsapp: string;
  email: string;
  telefono: string;
  instagram: string;
  titular: string;
  nif: string;
  costeEnvio: number;
  envioGratisDesde: number;
  categorias: string[];
  /** true si la pasarela no tiene clave configurada y los pagos se simulan. */
  pagoDemo: boolean;
}

export interface LineaPedido { productoId: number; talla: string; color: string; cantidad: number; }

export interface EstadoPago {
  referencia: string;
  estado: 'pagado' | 'pendiente' | 'cancelado';
  email: string | null;
  total: number | null;
  demo: boolean;
}

/** Datos de la tienda física (los mismos que en application.properties). */
export const TIENDA_FISICA = {
  direccion: 'Avenida de la Viñuela, 10 y 12',
  horario: '10:00 a 13:30 y 17:30 a 20:30',
  telefono: '608 621 647',
  whatsapp: '34608621647',
  mapa: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('MiMi moda y complementos, Avenida de la Viñuela 10'),
};

/** Categorías de la web y sus subfiltros (deben coincidir con Catalogo.java). */
export const CATEGORIAS = ['Ropa', 'Calzado', 'Bolsos', 'Complementos', 'MiMi Kids'];
export const TIPOS_ROPA = ['Conjuntos', 'Abrigos y chaquetas', 'Pantalones', 'Blusas y camisetas'];
export const TIPOS_CALZADO = ['Botas', 'Bailarinas', 'Sandalias'];
export const TIPOS_KIDS = ['Ropa', 'Calzado', 'Complementos'];

/** Valores por defecto mientras carga /api/tienda (o si el backend no responde). */
export const INFO_POR_DEFECTO: TiendaInfo = {
  nombre: 'MiMi moda y complementos', lema: 'Moda para cada etapa, estilo para cada historia', ciudad: '',
  direccion: TIENDA_FISICA.direccion, horario: TIENDA_FISICA.horario, whatsapp: TIENDA_FISICA.whatsapp,
  email: '', telefono: TIENDA_FISICA.telefono, instagram: 'mimi_modaycomplementos', titular: '', nif: '',
  costeEnvio: 4.95, envioGratisDesde: 0, pagoDemo: false,
  categorias: ['Ropa', 'Calzado', 'Bolsos', 'Complementos', 'MiMi Kids'],
};

/** % de descuento redondeado, o 0 si no tiene precio anterior */
export function descuento(p: Producto): number {
  return p.precioAntes ? Math.round((1 - p.precio / p.precioAntes) * 100) : 0;
}

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/api`;
  private info$?: Observable<TiendaInfo>;

  /** Subfiltros de cada categoría (se editan desde el admin). null = aún no han llegado. */
  readonly subfiltros = signal<Subfiltro[] | null>(null);
  /** Número del cartel «Descuentos hasta X%». Lo cambia el admin. */
  readonly descuentoMax = signal(20);
  readonly tipos = computed<Record<string, string[]>>(() => {
    const l = this.subfiltros();
    if (!l) return { 'Ropa': TIPOS_ROPA, 'Calzado': TIPOS_CALZADO, 'MiMi Kids': TIPOS_KIDS };
    const r: Record<string, string[]> = {};
    for (const s of l) (r[s.categoria] ??= []).push(s.nombre);
    return r;
  });

  constructor() { this.cargarSubfiltros(); this.cargarAjustes(); }

  cargarAjustes() {
    this.http.get<{ descuentoMax: number }>(`${this.api}/ajustes`).subscribe({ next: a => this.descuentoMax.set(a.descuentoMax), error: () => {} });
  }

  cargarSubfiltros() {
    this.http.get<Subfiltro[]>(`${this.api}/subfiltros`).subscribe({ next: l => this.subfiltros.set(l), error: () => {} });
  }

  /** Datos de la tienda (se piden una sola vez). */
  info(): Observable<TiendaInfo> {
    return this.info$ ??= this.http.get<TiendaInfo>(`${this.api}/tienda`).pipe(shareReplay(1));
  }

  productos(categoria?: string, destacados = false): Observable<Producto[]> {
    const params: Record<string, string> = {};
    if (categoria) params['categoria'] = categoria;
    if (destacados) params['destacados'] = 'true';
    return this.http.get<Producto[]>(`${this.api}/productos`, { params }).pipe(map(l => l.map(conRuta)));
  }

  producto(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.api}/productos/${id}`).pipe(map(conRuta));
  }

  relacionados(id: number): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.api}/productos/${id}/relacionados`).pipe(map(l => l.map(conRuta)));
  }

  /** Crea el pago en la pasarela y devuelve la URL a la que redirigir al cliente. */
  checkout(lineas: LineaPedido[]): Observable<{ url: string; referencia: string }> {
    return this.http.post<{ url: string; referencia: string }>(`${this.api}/pagos/checkout`, { lineas });
  }

  estadoPago(sessionId: string): Observable<EstadoPago> {
    return this.http.get<EstadoPago>(`${this.api}/pagos/sesion/${encodeURIComponent(sessionId)}`);
  }
}
