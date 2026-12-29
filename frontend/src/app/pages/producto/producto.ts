import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { Color, Producto, TiendaService, descuento, unidadesVariante } from '../../services/tienda.service';
import { FavoritosService } from '../../services/favoritos.service';
import { enlaceContacto, hayWhatsapp } from '../../services/contacto';
import { CarritoService } from '../../services/carrito.service';
import { CarruselProductos } from '../../components/carrusel-productos/carrusel-productos';
import { MARCA } from '../../services/titulo.strategy';

/** Comprueba si existe una imagen (para detectar las fotos extra del producto). */
function existeImagen(url: string): Promise<boolean> {
  return new Promise(resolve => {
    if (typeof Image === 'undefined') return resolve(false);
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

@Component({
  selector: 'app-producto-page',
  imports: [RouterLink, CurrencyPipe, CarruselProductos],
  template: `
    @if (producto(); as p) {
      <section class="max-w-7xl mx-auto px-5 pt-10">
        <nav class="text-xs uppercase tracking-widest text-ink-soft" aria-label="Ruta de navegación">
          <a routerLink="/tienda" class="hover:text-ink">Tienda</a>
          <span class="mx-2" aria-hidden="true">/</span>
          <a routerLink="/tienda" [queryParams]="{ categoria: p.categoria }" class="hover:text-ink">{{ p.categoria }}</a>
        </nav>

        <div class="mt-6 grid md:grid-cols-2 gap-10 lg:gap-16">
          <div class="md:sticky md:top-28 self-start w-full">
            <div class="relative aspect-[3/4] overflow-hidden rounded-2xl"
                 [style.background]="'linear-gradient(160deg,' + p.tonoA + ',' + p.tonoB + ')'"
                 (touchstart)="tocarInicio($event)" (touchend)="tocarFin($event)">
              @if (fotoActual() && !sinFoto()) {
                <button type="button" (click)="abrirVisor()" aria-label="Ampliar foto" class="absolute inset-0 w-full h-full cursor-zoom-in">
                  <img [src]="fotoActual()" [alt]="p.nombre + ' en color ' + (color()?.nombre ?? '')" (error)="sinFoto.set(true)"
                       fetchpriority="high" decoding="async" class="absolute inset-0 w-full h-full object-cover">
                </button>
                <span class="pointer-events-none absolute bottom-3 right-3 w-10 h-10 rounded-full bg-white/90 text-ink grid place-items-center shadow" aria-hidden="true">
                  <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5"/></svg>
                </span>
              } @else {
                <span class="material-symbols-outlined absolute inset-0 grid place-items-center text-white/50" aria-hidden="true"
                      style="font-size:180px; font-variation-settings:'wght' 100">checkroom</span>
              }
              <div class="pointer-events-none absolute top-4 left-4 flex gap-2">
                @if (p.nuevo) { <span class="bg-white text-pine text-[10px] uppercase tracking-widest px-2 py-1 rounded-full">Novedad</span> }
                @if (p.precioAntes) { <span class="bg-ink text-white text-[10px] uppercase tracking-widest px-2 py-1">Descuento {{ descuento(p) }}%</span> }
              </div>
              @if (fotos().length > 1) {
                <button type="button" (click)="anterior()" aria-label="Foto anterior" class="hidden sm:grid absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 place-items-center shadow hover:bg-white">
                  <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
                </button>
                <button type="button" (click)="siguiente()" aria-label="Foto siguiente" class="hidden sm:grid absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 place-items-center shadow hover:bg-white">
                  <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
                </button>
                <span class="pointer-events-none absolute bottom-4 left-4 bg-ink/70 text-white text-[11px] tracking-widest px-3 py-1 rounded-full">{{ indice() + 1 }} / {{ fotos().length }}</span>
              }
            </div>
            @if (fotos().length > 1) {
              <div class="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="Fotos del producto">
                @for (f of fotos(); track f; let i = $index) {
                  <button type="button" role="tab" (click)="indice.set(i)" [attr.aria-selected]="indice() === i" [attr.aria-label]="'Ver foto ' + (i + 1)"
                          class="shrink-0 w-16 aspect-[3/4] rounded-lg overflow-hidden border-2 transition"
                          [class]="indice() === i ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'">
                    <img [src]="f" alt="" class="w-full h-full object-cover" loading="lazy">
                  </button>
                }
              </div>
            }
          </div>

          @if (visor() && fotoActual()) {
            <div class="fixed inset-0 z-[90] bg-black/92 flex flex-col" role="dialog" aria-modal="true" aria-label="Fotos de {{ p.nombre }}"
                 (touchstart)="tocarInicio($event)" (touchend)="tocarFin($event)">
              <div class="flex items-center justify-between px-4 h-14 text-white shrink-0">
                <span class="text-xs tracking-[0.25em] uppercase">{{ indice() + 1 }} / {{ fotos().length }}</span>
                <button type="button" (click)="cerrarVisor()" aria-label="Cerrar" class="w-11 h-11 grid place-items-center rounded-full hover:bg-white/15">
                  <span class="material-symbols-outlined" aria-hidden="true">close</span>
                </button>
              </div>
              <div class="relative flex-1 min-h-0 grid place-items-center overflow-hidden" (click)="cerrarVisor()">
                <img [src]="fotoActual()" [alt]="p.nombre" (click)="alternarZoom($event)" draggable="false"
                     class="max-h-full max-w-full object-contain select-none transition-transform duration-300"
                     [class]="zoom() ? 'scale-[2.2] cursor-zoom-out' : 'cursor-zoom-in'" [style.transform-origin]="origen()">
                @if (fotos().length > 1) {
                  <button type="button" (click)="anterior(); $event.stopPropagation()" aria-label="Foto anterior" class="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 grid place-items-center shadow">
                    <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
                  </button>
                  <button type="button" (click)="siguiente(); $event.stopPropagation()" aria-label="Foto siguiente" class="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/90 grid place-items-center shadow">
                    <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
                  </button>
                }
              </div>
              <p class="shrink-0 py-3 text-center text-[11px] tracking-[0.2em] uppercase text-white/70">Toca la foto para acercar</p>
            </div>
          }

          <div class="md:py-6">
            <h1 class="text-4xl sm:text-5xl">{{ p.nombre }}</h1>
            <p class="mt-4 text-2xl">
              <span [class.text-clay]="p.precioAntes">{{ p.precio | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
              @if (p.precioAntes) {
                <span class="ml-3 text-base text-ink-soft line-through"><span class="sr-only">Antes: </span>{{ p.precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
              }
            </p>
            <p class="text-xs text-ink-soft mt-1">IVA incluido</p>
            @if (p.stock <= 0) {
              <p class="mt-3 text-xs uppercase tracking-[0.18em] text-clay">Agotado · pregúntanos por WhatsApp si volverá</p>
            } @else if (p.stock <= 3) {
              <p class="mt-3 text-xs uppercase tracking-[0.18em] text-ink"><span aria-hidden="true">● </span>Últimas unidades</p>
            } @else if (p.stock < 10) {
              <p class="mt-3 text-xs uppercase tracking-[0.18em] text-wine"><span aria-hidden="true">● </span>Quedan menos de 10 unidades</p>
            }
            <p class="mt-6 text-ink-soft max-w-lg">{{ p.descripcion }}</p>

            <fieldset class="mt-8">
              <legend class="text-xs uppercase tracking-widest">Color: <span class="text-ink-soft normal-case tracking-normal">{{ color()?.nombre }}</span></legend>
              <div class="mt-3 flex flex-wrap gap-3">
                @for (c of p.colores; track c.nombre) {
                  <button type="button" (click)="elegirColor(p, c)" [title]="c.nombre" [attr.aria-label]="c.nombre"
                          [attr.aria-pressed]="color()?.nombre === c.nombre"
                          class="w-9 h-9 rounded-full border-2 transition"
                          [class]="color()?.nombre === c.nombre ? 'border-ink ring-2 ring-offset-2 ring-offset-paper ring-ink/20' : 'border-ink/20'"
                          [style.background]="c.hex"></button>
                }
              </div>
            </fieldset>

            <fieldset class="mt-8">
              <legend class="text-xs uppercase tracking-widest">Talla</legend>
              <div class="mt-3 flex flex-wrap gap-2">
                @for (t of p.tallas; track t) {
                  <button type="button" (click)="elegirTalla(t)" [attr.aria-pressed]="talla() === t" [disabled]="agotada(p, t)"
                          class="min-w-12 px-3 h-11 border rounded-lg text-sm transition disabled:opacity-35 disabled:line-through disabled:cursor-not-allowed"
                          [class]="talla() === t ? 'bg-pine text-white border-pine' : 'border-ink/30 hover:border-ink'">{{ t }}</button>
                }
              </div>
              @if (faltaTalla()) {
                <p class="mt-2 text-sm text-clay" role="alert">Elige una talla para continuar.</p>
              }
            </fieldset>

            <div class="mt-8 flex gap-3">
              <button (click)="anadir(p)" class="btn btn-dark flex-1 disabled:opacity-50" [disabled]="p.stock <= 0">
                <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">local_mall</span>
                {{ p.stock <= 0 ? 'Agotado' : 'Añadir a la bolsa' }}
              </button>
              <button (click)="favs.alternar(p.id)" class="w-12 h-12 shrink-0 border border-pine rounded-full grid place-items-center text-pine"
                      [attr.aria-label]="favs.es(p.id) ? 'Quitar de favoritos' : 'Guardar en favoritos'" [attr.aria-pressed]="favs.es(p.id)">
                <span class="material-symbols-outlined" aria-hidden="true" [style.font-variation-settings]="favs.es(p.id) ? lleno : vacio">favorite</span>
              </button>
            </div>
            <a [href]="preguntar(p)" target="_blank" rel="noopener" class="btn btn-outline w-full mt-3">
              {{ whatsapp ? 'Preguntar por WhatsApp' : 'Preguntar por Instagram' }}
            </a>
            <div aria-live="polite">
              @if (sinStock()) {
                <p class="mt-3 text-sm text-clay" role="alert">
                  Ya tienes en tu bolsa todas las unidades que quedan de este color y talla. <a routerLink="/carrito" class="underline">Ver bolsa</a>
                </p>
              }
              @if (anadido()) {
                <div class="mt-3 flex items-center justify-between gap-3 text-sm bg-stone rounded-2xl px-4 py-3">
                  <span class="text-pine-dark">✓ Añadido a la bolsa</span>
                  <a routerLink="/carrito" class="underline font-medium">Ver bolsa y pagar</a>
                </div>
              }
            </div>

            <ul class="mt-10 text-sm text-ink-soft space-y-3 border-t border-stone pt-6">
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">local_shipping</span>Envíos 24/48 h a península</li>
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">lock</span>Pago seguro con tarjeta, Apple Pay o Google Pay</li>
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">undo</span>
                <span>14 días para cambios y devoluciones · <a routerLink="/envios-y-devoluciones" class="underline">Más info</a></span></li>
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">chat</span>
                <span>¿Dudas con la talla? Escríbenos por <a [href]="preguntar(p)" target="_blank" rel="noopener" class="underline">WhatsApp</a> o ven a vernos a la tienda</span></li>
            </ul>
          </div>
        </div>
      </section>

      @if (relacionados().length) {
        <section class="max-w-7xl mx-auto px-5 mt-24">
          <p class="font-script text-2xl text-pine">Combínalo con</p>
          <h2 class="text-3xl sm:text-4xl mt-1">También te puede gustar</h2>
          <app-carrusel-productos class="block mt-10" [productos]="relacionados()" />
        </section>
      }
    } @else if (noExiste()) {
      <div class="text-center py-32">
        <h1 class="text-3xl">Este producto ya no está disponible</h1>
        <a routerLink="/tienda" class="btn btn-dark mt-8">Volver a la tienda</a>
      </div>
    } @else {
      <div class="max-w-7xl mx-auto px-5 pt-16 grid md:grid-cols-2 gap-10" aria-hidden="true">
        <div class="aspect-[3/4] rounded-2xl bg-stone animate-pulse"></div>
        <div class="space-y-4 md:py-6">
          <div class="h-12 w-3/4 rounded bg-stone animate-pulse"></div>
          <div class="h-8 w-1/4 rounded bg-stone animate-pulse"></div>
          <div class="h-24 w-full rounded bg-stone animate-pulse"></div>
        </div>
      </div>
    }
  `,
  host: { '(document:keydown)': 'tecla($event)' }
})
export class ProductoPage implements OnInit {
  private tienda = inject(TiendaService);
  private route = inject(ActivatedRoute);
  private carrito = inject(CarritoService);
  private title = inject(Title);
  private meta = inject(Meta);
  favs = inject(FavoritosService);
  whatsapp = hayWhatsapp;
  lleno = "'FILL' 1";
  vacio = "'FILL' 0";

  producto = signal<Producto | null>(null);
  relacionados = signal<Producto[]>([]);
  noExiste = signal(false);
  color = signal<Color | null>(null);
  talla = signal<string | null>(null);
  faltaTalla = signal(false);
  anadido = signal(false);
  sinStock = signal(false);
  sinFoto = signal(false);

  // ----- fotos y visor -----
  fotos = signal<string[]>([]);
  indice = signal(0);
  fotoActual = computed(() => this.fotos()[this.indice()] ?? null);
  visor = signal(false);
  zoom = signal(false);
  origen = signal('50% 50%');
  private xInicio = 0;

  ngOnInit() {
    this.route.paramMap.subscribe(m => {
      const id = Number(m.get('id'));
      this.producto.set(null);
      this.relacionados.set([]);
      this.noExiste.set(false);
      this.talla.set(null);
      this.faltaTalla.set(false);
      this.anadido.set(false);
      this.sinStock.set(false);
      this.sinFoto.set(false);
      this.fotos.set([]);
      this.indice.set(0);
      this.visor.set(false);
      this.zoom.set(false);
      if (!Number.isInteger(id) || id <= 0) {
        this.noExiste.set(true);
        return;
      }
      this.tienda.producto(id).subscribe({
        next: p => {
          this.producto.set(p);
          this.cargarFotos(p);
          this.color.set(p.colores[0] ?? null);
          if (p.tallas.length === 1) this.talla.set(p.tallas[0]);
          this.title.setTitle(`${p.nombre} · ${MARCA}`);
          this.meta.updateTag({ name: 'description', content: `${p.descripcion} Envío 24/48 h a península.` });
        },
        error: () => {
          this.noExiste.set(true);
          this.title.setTitle(`Producto no disponible · ${MARCA}`);
        },
      });
      this.tienda.relacionados(id).subscribe({ next: r => this.relacionados.set(r), error: () => {} });
    });
  }

  /**
   * Fotos del producto: la principal (25.jpg) y las extra con el mismo nombre y -2, -3…
   * (25-2.jpg, 25-3.jpg…, hasta 8). Basta con subir los archivos a /img/productos; no hay que tocar código.
   */
  private async cargarFotos(p: Producto) {
    if (p.fotos?.length) { this.fotos.set(p.fotos); return; }
    if (!p.imagen) return;
    this.fotos.set([p.imagen]);
    const ext = /\.(jpe?g|png|webp)$/i.exec(p.imagen)?.[0] ?? '.jpg';
    const base = p.imagen.slice(0, p.imagen.length - ext.length);
    for (let n = 2; n <= 8; n++) {
      const url = `${base}-${n}${ext}`;
      if (!(await existeImagen(url))) break;
      if (this.producto()?.id !== p.id) return;
      this.fotos.update(f => [...f, url]);
    }
  }

  anterior() { this.moverFoto(-1); }
  siguiente() { this.moverFoto(1); }

  private moverFoto(d: number) {
    const n = this.fotos().length;
    if (n < 2) return;
    this.indice.update(i => (i + d + n) % n);
    this.zoom.set(false);
  }

  abrirVisor() {
    if (!this.fotoActual()) return;
    this.zoom.set(false);
    this.visor.set(true);
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
  }

  cerrarVisor() {
    this.visor.set(false);
    this.zoom.set(false);
    if (typeof document !== 'undefined') document.body.style.overflow = '';
  }

  alternarZoom(e: MouseEvent) {
    e.stopPropagation();
    const img = e.target as HTMLElement;
    const r = img.getBoundingClientRect();
    this.origen.set(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
    this.zoom.update(z => !z);
  }

  tocarInicio(e: TouchEvent) { this.xInicio = e.changedTouches[0].clientX; }

  /** Deslizar el dedo cambia de foto. */
  tocarFin(e: TouchEvent) {
    if (this.zoom()) return;
    const dx = e.changedTouches[0].clientX - this.xInicio;
    if (Math.abs(dx) > 50) this.moverFoto(dx < 0 ? 1 : -1);
  }

  tecla(e: KeyboardEvent) {
    if (!this.visor()) return;
    if (e.key === 'Escape') this.cerrarVisor();
    else if (e.key === 'ArrowLeft') this.anterior();
    else if (e.key === 'ArrowRight') this.siguiente();
  }

  elegirColor(p: Producto, c: Color) {
    this.color.set(c);
    const t = this.talla();
    if (t && unidadesVariante(p, c.nombre, t) <= 0) this.talla.set(null);
  }

  agotada(p: Producto, t: string) {
    return unidadesVariante(p, this.color()?.nombre, t) <= 0;
  }

  elegirTalla(t: string) {
    this.talla.set(t);
    this.faltaTalla.set(false);
  }

  descuento = descuento;

  preguntar(p: Producto) {
    return enlaceContacto('Hola, estoy interesada en este producto: ' + p.nombre + ' ' + location.origin + '/producto/' + p.id);
  }

  anadir(p: Producto) {
    const talla = this.talla();
    const color = this.color();
    if (!talla || !color) {
      this.faltaTalla.set(true);
      return;
    }
    this.faltaTalla.set(false);
    const ok = this.carrito.anadir({
      productoId: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen, stock: unidadesVariante(p, color.nombre, talla),
      talla, color: color.nombre, colorHex: color.hex, tonoA: p.tonoA, tonoB: p.tonoB,
    });
    this.sinStock.set(!ok);
    this.anadido.set(ok);
  }
}
