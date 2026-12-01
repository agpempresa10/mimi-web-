import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { Color, Producto, TiendaService } from '../../services/tienda.service';
import { CarritoService } from '../../services/carrito.service';
import { ProductoCard } from '../../components/producto-card/producto-card';
import { MARCA } from '../../services/titulo.strategy';

@Component({
  selector: 'app-producto-page',
  imports: [RouterLink, CurrencyPipe, ProductoCard],
  template: `
    @if (producto(); as p) {
      <section class="max-w-7xl mx-auto px-5 pt-10">
        <nav class="text-xs uppercase tracking-widest text-ink-soft" aria-label="Ruta de navegación">
          <a routerLink="/tienda" class="hover:text-ink">Tienda</a>
          <span class="mx-2" aria-hidden="true">/</span>
          <a routerLink="/tienda" [queryParams]="{ categoria: p.categoria }" class="hover:text-ink">{{ p.categoria }}</a>
        </nav>

        <div class="mt-6 grid md:grid-cols-2 gap-10 lg:gap-16">
          <div class="relative aspect-[3/4] overflow-hidden rounded-2xl md:sticky md:top-28 self-start w-full"
               [style.background]="'linear-gradient(160deg,' + p.tonoA + ',' + p.tonoB + ')'">
            @if (p.imagen && !sinFoto()) {
              <img [src]="p.imagen" [alt]="p.nombre + ' en color ' + (color()?.nombre ?? '')" (error)="sinFoto.set(true)"
                   fetchpriority="high" decoding="async" class="absolute inset-0 w-full h-full object-cover">
            } @else {
              <span class="material-symbols-outlined absolute inset-0 grid place-items-center text-white/50" aria-hidden="true"
                    style="font-size:180px; font-variation-settings:'wght' 100">checkroom</span>
            }
            <div class="absolute top-4 left-4 flex gap-2">
              @if (p.nuevo) { <span class="bg-white text-pine text-[10px] uppercase tracking-widest px-2 py-1 rounded-full">Novedad</span> }
              @if (p.precioAntes) { <span class="bg-clay text-white text-[10px] uppercase tracking-widest px-2 py-1 rounded-full">-{{ descuento(p) }}%</span> }
            </div>
          </div>

          <div class="md:py-6">
            <h1 class="text-4xl sm:text-5xl">{{ p.nombre }}</h1>
            <p class="mt-4 text-2xl">
              <span [class.text-clay]="p.precioAntes">{{ p.precio | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
              @if (p.precioAntes) {
                <span class="ml-3 text-base text-ink-soft line-through"><span class="sr-only">Antes: </span>{{ p.precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
              }
            </p>
            <p class="text-xs text-ink-soft mt-1">IVA incluido</p>
            <p class="mt-6 text-ink-soft max-w-lg">{{ p.descripcion }}</p>

            <fieldset class="mt-8">
              <legend class="text-xs uppercase tracking-widest">Color: <span class="text-ink-soft normal-case tracking-normal">{{ color()?.nombre }}</span></legend>
              <div class="mt-3 flex flex-wrap gap-3">
                @for (c of p.colores; track c.nombre) {
                  <button type="button" (click)="color.set(c)" [title]="c.nombre" [attr.aria-label]="c.nombre"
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
                  <button type="button" (click)="elegirTalla(t)" [attr.aria-pressed]="talla() === t"
                          class="min-w-12 px-3 h-11 border rounded-lg text-sm transition"
                          [class]="talla() === t ? 'bg-pine text-white border-pine' : 'border-ink/30 hover:border-ink'">{{ t }}</button>
                }
              </div>
              @if (faltaTalla()) {
                <p class="mt-2 text-sm text-clay" role="alert">Elige una talla para continuar.</p>
              }
            </fieldset>

            <button (click)="anadir(p)" class="btn btn-dark w-full mt-8">
              <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">shopping_bag</span>
              Añadir al carrito
            </button>
            <div aria-live="polite">
              @if (anadido()) {
                <div class="mt-3 flex items-center justify-between gap-3 text-sm bg-stone rounded-2xl px-4 py-3">
                  <span class="text-pine-dark">✓ Añadido al carrito</span>
                  <a routerLink="/carrito" class="underline font-medium">Ver carrito y pagar</a>
                </div>
              }
            </div>

            <ul class="mt-10 text-sm text-ink-soft space-y-3 border-t border-stone pt-6">
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">local_shipping</span>Envíos 24/48 h a península</li>
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">lock</span>Pago seguro con tarjeta, Apple Pay o Google Pay</li>
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">undo</span>
                <span>14 días para cambios y devoluciones · <a routerLink="/envios-y-devoluciones" class="underline">Más info</a></span></li>
              <li class="flex gap-3"><span class="material-symbols-outlined text-pine" style="font-size:20px" aria-hidden="true">chat</span>
                <span>¿Dudas con la talla? Escríbenos por <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener" class="underline">Instagram</a></span></li>
            </ul>
          </div>
        </div>
      </section>

      @if (relacionados().length) {
        <section class="max-w-7xl mx-auto px-5 mt-24">
          <p class="font-script text-2xl text-pine">Combínalo con</p>
          <h2 class="text-3xl sm:text-4xl mt-1">También te puede gustar</h2>
          <div class="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10">
            @for (r of relacionados(); track r.id) {
              <app-producto-card [producto]="r" />
            }
          </div>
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
  `
})
export class ProductoPage implements OnInit {
  private tienda = inject(TiendaService);
  private route = inject(ActivatedRoute);
  private carrito = inject(CarritoService);
  private title = inject(Title);
  private meta = inject(Meta);

  producto = signal<Producto | null>(null);
  relacionados = signal<Producto[]>([]);
  noExiste = signal(false);
  color = signal<Color | null>(null);
  talla = signal<string | null>(null);
  faltaTalla = signal(false);
  anadido = signal(false);
  sinFoto = signal(false);

  ngOnInit() {
    this.route.paramMap.subscribe(m => {
      const id = Number(m.get('id'));
      this.producto.set(null);
      this.relacionados.set([]);
      this.noExiste.set(false);
      this.talla.set(null);
      this.faltaTalla.set(false);
      this.anadido.set(false);
      this.sinFoto.set(false);
      if (!Number.isInteger(id) || id <= 0) {
        this.noExiste.set(true);
        return;
      }
      this.tienda.producto(id).subscribe({
        next: p => {
          this.producto.set(p);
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

  elegirTalla(t: string) {
    this.talla.set(t);
    this.faltaTalla.set(false);
  }

  descuento(p: Producto) {
    return p.precioAntes ? Math.round((1 - p.precio / p.precioAntes) * 100) : 0;
  }

  anadir(p: Producto) {
    const talla = this.talla();
    const color = this.color();
    if (!talla || !color) {
      this.faltaTalla.set(true);
      return;
    }
    this.faltaTalla.set(false);
    this.carrito.anadir({
      productoId: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen,
      talla, color: color.nombre, colorHex: color.hex, tonoA: p.tonoA, tonoB: p.tonoB,
    });
    this.anadido.set(true);
  }
}
