import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, shareReplay } from 'rxjs';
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
}

export interface TiendaInfo {
  nombre: string;
  lema: string;
  ciudad: string;
  direccion: string;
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

/** Valores por defecto mientras carga /api/tienda (o si el backend no responde). */
export const INFO_POR_DEFECTO: TiendaInfo = {
  nombre: 'MiMi moda y complementos', lema: 'Moda para todas las tallas', ciudad: '', direccion: '',
  email: '', telefono: '', instagram: 'mimi_modaycomplementos', titular: '', nif: '',
  costeEnvio: 4.95, envioGratisDesde: 0, pagoDemo: false,
  categorias: ['Ropa', 'Conjuntos', 'Abrigos y chaquetas', 'Calzado', 'Bolsos', 'MiMi Kids'],
};

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/api`;
  private info$?: Observable<TiendaInfo>;

  /** Datos de la tienda (se piden una sola vez). */
  info(): Observable<TiendaInfo> {
    return this.info$ ??= this.http.get<TiendaInfo>(`${this.api}/tienda`).pipe(shareReplay(1));
  }

  productos(categoria?: string, destacados = false): Observable<Producto[]> {
    const params: Record<string, string> = {};
    if (categoria) params['categoria'] = categoria;
    if (destacados) params['destacados'] = 'true';
    return this.http.get<Producto[]>(`${this.api}/productos`, { params });
  }

  producto(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.api}/productos/${id}`);
  }

  relacionados(id: number): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.api}/productos/${id}/relacionados`);
  }

  /** Crea el pago en la pasarela y devuelve la URL a la que redirigir al cliente. */
  checkout(lineas: LineaPedido[]): Observable<{ url: string; referencia: string }> {
    return this.http.post<{ url: string; referencia: string }>(`${this.api}/pagos/checkout`, { lineas });
  }

  estadoPago(sessionId: string): Observable<EstadoPago> {
    return this.http.get<EstadoPago>(`${this.api}/pagos/sesion/${encodeURIComponent(sessionId)}`);
  }
}
