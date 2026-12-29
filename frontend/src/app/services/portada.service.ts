import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

/** Todas las fotos de la web que se pueden cambiar desde el admin. */
export interface HuecoFoto { id: number; grupo: string; titulo: string; aspecto: string; deSiempre: string; consejo: string; }

export const HUECOS: HuecoFoto[] = [
  { id: 1, grupo: 'Portada', titulo: 'Portada · foto izquierda', aspecto: 'aspect-square', deSiempre: '/img/productos/23.jpg', consejo: '' },
  { id: 2, grupo: 'Portada', titulo: 'Portada · foto derecha', aspecto: 'aspect-square', deSiempre: '/img/productos/25.jpg', consejo: '' },
  { id: 3, grupo: 'Inicio', titulo: 'Sobre nosotras (inicio)', aspecto: 'aspect-[4/5]', deSiempre: '/img/productos/22.jpg', consejo: 'Vertical 4:5' },
  { id: 4, grupo: 'Colecciones', titulo: 'Ropa', aspecto: 'aspect-[4/5]', deSiempre: '/img/productos/25.jpg', consejo: 'Vertical 4:5' },
  { id: 5, grupo: 'Colecciones', titulo: 'Conjuntos', aspecto: 'aspect-[4/5]', deSiempre: '/img/productos/22.jpg', consejo: 'Vertical 4:5' },
  { id: 6, grupo: 'Colecciones', titulo: 'Abrigos y chaquetas', aspecto: 'aspect-[4/5]', deSiempre: '/img/productos/1.jpg', consejo: 'Vertical 4:5' },
  { id: 7, grupo: 'Colecciones', titulo: 'Calzado', aspecto: 'aspect-[4/5]', deSiempre: '/img/productos/16.jpg', consejo: 'Vertical 4:5' },
  { id: 8, grupo: 'Colecciones', titulo: 'Bolsos', aspecto: 'aspect-[4/5]', deSiempre: '/img/productos/11.jpg', consejo: 'Vertical 4:5' },
  { id: 9, grupo: 'Colecciones', titulo: 'MiMi Kids', aspecto: 'aspect-[4/5]', deSiempre: '/img/productos/4.jpg', consejo: 'Vertical 4:5' },
  { id: 13, grupo: 'Sobre nosotras (página)', titulo: 'Logo de arriba', aspecto: 'aspect-square', deSiempre: '/img/logo-mimi.webp', consejo: 'Cuadrada 1:1' },
  { id: 10, grupo: 'Sobre nosotras (página)', titulo: 'Escaparate de la tienda', aspecto: 'aspect-[4/5]', deSiempre: '/img/escaparate.jpg', consejo: 'Vertical 4:5' },
  { id: 11, grupo: 'Sobre nosotras (página)', titulo: 'MiMi (mujer)', aspecto: 'aspect-[4/3]', deSiempre: '/img/productos/25.jpg', consejo: 'Horizontal 4:3' },
  { id: 12, grupo: 'Sobre nosotras (página)', titulo: 'MiMi Kids', aspecto: 'aspect-[4/3]', deSiempre: '/img/productos/13.jpg', consejo: 'Horizontal 4:3' },
];

const DE_SIEMPRE: Record<number, string> = Object.fromEntries(HUECOS.map(h => [h.id, h.deSiempre]));

/** Fotos de la portada: las que sube el admin, o las de siempre si no hay. */
@Injectable({ providedIn: 'root' })
export class PortadaService {
  private http = inject(HttpClient);
  private versiones = signal<Record<number, number>>({});
  /** 'una' = una foto grande · 'dos' = dos fotos (en el móvil siempre se ve solo la primera). */
  modo = signal<'una' | 'dos'>('dos');

  constructor() { this.cargar(); }

  async cargar() {
    try {
      const r = await firstValueFrom(this.http.get<{ modo: string; fotos: { posicion: number; version: number }[] }>(`${environment.apiUrl}/api/portada`));
      this.modo.set(r.modo === 'una' ? 'una' : 'dos');
      this.versiones.set(Object.fromEntries(r.fotos.map(x => [x.posicion, x.version])));
    } catch { /* se quedan las de siempre */ }
  }

  personalizada(pos: number) { return !!this.versiones()[pos]; }

  url(pos: number): string {
    const v = this.versiones()[pos];
    return v ? `${environment.apiUrl}/api/portada/${pos}/foto?v=${v}` : DE_SIEMPRE[pos];
  }
}
