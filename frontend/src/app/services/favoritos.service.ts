import { Injectable, computed, signal } from '@angular/core';

const CLAVE = 'myc-favoritos';

@Injectable({ providedIn: 'root' })
export class FavoritosService {
  readonly ids = signal<number[]>(this.cargar());
  readonly cantidad = computed(() => this.ids().length);

  es(id: number) {
    return this.ids().includes(id);
  }

  alternar(id: number) {
    this.ids.update(ids => (ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]));
    try { localStorage.setItem(CLAVE, JSON.stringify(this.ids())); } catch { /* sin almacenamiento */ }
  }

  private cargar(): number[] {
    try { return JSON.parse(localStorage.getItem(CLAVE) ?? '[]'); } catch { return []; }
  }
}
