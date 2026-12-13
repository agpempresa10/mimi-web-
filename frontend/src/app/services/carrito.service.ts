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
  /** Unidades disponibles del producto (en total, sumando tallas y colores). */
  stock?: number;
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

  /** Unidades de un producto que ya hay en la bolsa (todas sus tallas y colores). */
  unidadesDe(productoId: number) {
    return this.lineas().filter(l => l.productoId === productoId).reduce((t, l) => t + l.cantidad, 0);
  }

  /** ¿Se puede añadir una unidad más de este producto sin pasar del stock? */
  quedanParaAnadir(productoId: number, stock: number | undefined) {
    return stock === undefined || this.unidadesDe(productoId) < stock;
  }

  /** Añade una unidad. Devuelve false si no queda stock para añadirla. */
  anadir(nueva: NuevaLinea): boolean {
    if (!this.quedanParaAnadir(nueva.productoId, nueva.stock)) return false;
    const existente = this.lineas().find(l => this.misma(l, nueva));
    if (existente && existente.cantidad >= MAX_UNIDADES) return false;
    this.lineas.update(ls => existente
      ? ls.map(l => (l === existente ? { ...l, ...nueva, cantidad: l.cantidad + 1 } : l))
      : [...ls, { ...nueva, cantidad: 1 }]);
    this.ultimoAnadido.update(n => n + 1);
    this.guardar();
    return true;
  }

  /** ¿Se puede subir la cantidad de esta línea? (límite por línea y stock del producto) */
  puedeSumar(linea: LineaCarrito) {
    return linea.cantidad < MAX_UNIDADES && this.quedanParaAnadir(linea.productoId, linea.stock);
  }

  cambiarCantidad(linea: LineaCarrito, delta: number) {
    if (delta > 0 && !this.puedeSumar(linea)) return;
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
