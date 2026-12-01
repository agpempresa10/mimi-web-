import { Injectable, computed, signal } from '@angular/core';

export interface LineaCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  talla: string;
  color: string;
  colorHex: string;
  tonoA: string;
  tonoB: string;
  imagen?: string | null;
  cantidad: number;
}

type NuevaLinea = Omit<LineaCarrito, 'cantidad'>;

const CLAVE = 'myc-carrito';
/** Máximo de unidades por línea (lo mismo que acepta el backend). */
export const MAX_UNIDADES = 20;

@Injectable({ providedIn: 'root' })
export class CarritoService {
  readonly lineas = signal<LineaCarrito[]>(this.cargar());
  readonly cantidad = computed(() => this.lineas().reduce((t, l) => t + l.cantidad, 0));
  readonly total = computed(() => this.lineas().reduce((t, l) => t + l.precio * l.cantidad, 0));
  /** Se incrementa cada vez que se añade algo (para animar el icono del carrito). */
  readonly ultimoAnadido = signal(0);

  constructor() {
    // Mantiene el carrito sincronizado si la tienda está abierta en varias pestañas
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', e => {
        if (e.key === CLAVE) this.lineas.set(this.cargar());
      });
    }
  }

  anadir(nueva: NuevaLinea) {
    this.lineas.update(ls => {
      const i = ls.findIndex(l => this.misma(l, nueva));
      if (i >= 0) return ls.map((l, j) => (j === i ? { ...l, ...nueva, cantidad: Math.min(MAX_UNIDADES, l.cantidad + 1) } : l));
      return [...ls, { ...nueva, cantidad: 1 }];
    });
    this.ultimoAnadido.update(n => n + 1);
    this.guardar();
  }

  cambiarCantidad(linea: LineaCarrito, delta: number) {
    this.lineas.update(ls =>
      ls.map(l => (this.misma(l, linea) ? { ...l, cantidad: Math.min(MAX_UNIDADES, Math.max(1, l.cantidad + delta)) } : l)));
    this.guardar();
  }

  quitar(linea: LineaCarrito) {
    this.lineas.update(ls => ls.filter(l => !this.misma(l, linea)));
    this.guardar();
  }

  vaciar() {
    this.lineas.set([]);
    this.guardar();
  }

  private misma(a: NuevaLinea, b: NuevaLinea) {
    return a.productoId === b.productoId && a.talla === b.talla && a.color === b.color;
  }

  private cargar(): LineaCarrito[] {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
      if (!Array.isArray(datos)) return [];
      // Descarta líneas corruptas o de versiones antiguas
      return datos.filter((l): l is LineaCarrito =>
        l && typeof l.productoId === 'number' && typeof l.talla === 'string' && typeof l.color === 'string'
        && typeof l.precio === 'number' && Number.isInteger(l.cantidad) && l.cantidad > 0)
        .map(l => ({ ...l, cantidad: Math.min(MAX_UNIDADES, l.cantidad) }));
    } catch {
      return [];
    }
  }

  private guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(this.lineas()));
    } catch { /* sin almacenamiento: el carrito vive solo en memoria */ }
  }
}
