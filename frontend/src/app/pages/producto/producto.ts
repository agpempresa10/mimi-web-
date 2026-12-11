import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { Color, Producto, TiendaService, descuento } from '../../services/tienda.service';
import { FavoritosService } from '../../services/favoritos.service';
import { enlaceContacto, hayWhatsapp } from '../../services/contacto';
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
              @if (p.precioAntes) { <span class="bg-ink text-white text-[10px] uppercase tracking-widest px-2 py-1">Descuento {{ descuento(p) }}%</span> }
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
                  Ya tienes en tu bolsa todas las unidades que quedan ({{ p.stock }}). <a routerLink="/carrito" class="underline">Ver bolsa</a>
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
      productoId: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen, stock: p.stock,
      talla, color: color.nombre, colorHex: color.hex, tonoA: p.tonoA, tonoB: p.tonoB,
    });
    this.sinStock.set(!ok);
    this.anadido.set(ok);
  }
}
