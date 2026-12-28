import { Component, ElementRef, OnDestroy, OnInit, input, viewChild } from '@angular/core';
import { Producto } from '../../services/tienda.service';
import { ProductoCard } from '../producto-card/producto-card';

/**
 * Pasarela de productos: se desliza de izquierda a derecha y al revés
 * (flechas, arrastrar con el dedo y avance automático hacia delante; se pausa con el ratón y se para al tocarlo).
 */
@Component({
  selector: 'app-carrusel-productos',
  imports: [ProductoCard],
  template: `
    <div class="relative group" (mouseenter)="pausa = true" (mouseleave)="pausa = false" (touchstart)="parado = true" (pointerdown)="parado = true" (wheel)="parado = true">
      <div #pista class="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        @for (p of productos(); track p.id) {
          <div class="snap-start shrink-0 basis-1/2 md:basis-1/4"><app-producto-card [producto]="p" /></div>
        }
      </div>
      <button type="button" (click)="parado = true; deslizar(-1)" aria-label="Anterior"
              class="hidden sm:grid absolute left-3 top-[38%] -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 text-ink shadow-lg place-items-center hover:bg-white hover:scale-105 transition">
        <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
      </button>
      <button type="button" (click)="parado = true; deslizar(1)" aria-label="Siguiente"
              class="hidden sm:grid absolute right-3 top-[38%] -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 text-ink shadow-lg place-items-center hover:bg-white hover:scale-105 transition">
        <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </button>
    </div>
  `
})
export class CarruselProductos implements OnInit, OnDestroy {
  productos = input.required<Producto[]>();
  /** Vaivén automático (ms). 0 = desactivado. */
  auto = input(1000);

  private pista = viewChild<ElementRef<HTMLElement>>('pista');
  pausa = false;
  parado = false;
  private reloj?: ReturnType<typeof setInterval>;

  ngOnInit() {
    const ms = this.auto();
    if (ms > 0 && typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.reloj = setInterval(() => { if (!this.pausa && !this.parado) this.deslizar(1, true); }, ms);
    }
  }

  ngOnDestroy() { if (this.reloj) clearInterval(this.reloj); }

  /** Mueve la pasarela un paso; al llegar a un extremo cambia de sentido. */
  deslizar(dir: number, auto = false) {
    const el = this.pista()?.nativeElement;
    if (!el) return;
    const paso = el.clientWidth / (window.innerWidth >= 768 ? 4 : 2);
    const max = el.scrollWidth - el.clientWidth - 2;
    if (auto) {
      if (el.scrollLeft >= max) { el.scrollTo({ left: 0, behavior: 'instant' }); return; }
    }
    el.scrollBy({ left: dir * paso, behavior: 'smooth' });
  }
}
