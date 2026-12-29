import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Color, Producto, descuento, unidadesVariante } from '../../services/tienda.service';
import { CarritoService } from '../../services/carrito.service';
import { FavoritosService } from '../../services/favoritos.service';

@Component({
  selector: 'app-producto-card',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <div class="group relative bg-white h-full flex flex-col">
      <!-- Imagen -->
      <div class="relative aspect-[3/4] overflow-hidden"
           [style.background]="'linear-gradient(160deg,' + producto().tonoA + ',' + producto().tonoB + ')'">
        <a [routerLink]="['/producto', producto().id]" class="absolute inset-0" [attr.aria-label]="producto().nombre">
          @if (producto().imagen && !sinFoto()) {
            <img [src]="producto().imagen" alt="" (error)="sinFoto.set(true)" loading="lazy" decoding="async"
                 class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
          } @else {
            <span aria-hidden="true" class="material-symbols-outlined absolute inset-0 grid place-items-center text-white/50"
                  style="font-size:96px; font-variation-settings:'wght' 200">checkroom</span>
          }
        </a>

        @if (dto() > 0) {
          <span class="absolute top-3 left-3 bg-ink text-white text-[8.5px] sm:text-[10px] tracking-[0.12em] uppercase px-2 py-0.5 pointer-events-none">
            Descuento {{ dto() }}%
          </span>
        } @else if (producto().nuevo) {
          <span class="absolute top-3 left-3 bg-white text-ink text-[8.5px] sm:text-[10px] tracking-[0.12em] uppercase px-2 py-0.5 pointer-events-none">
            Novedad
          </span>
        }

        <!-- Añadir rápido -->
        @if (aviso()) {
          <p class="absolute inset-x-3 bottom-3 bg-white/95 text-xs text-clay px-3 py-2 shadow" role="alert">{{ aviso() }}</p>
        } @else if (!eligiendo()) {
          @if (producto().stock > 0) {
            <button (click)="rapido()" [attr.aria-label]="'Añadir ' + producto().nombre + ' a la bolsa'"
                    class="absolute right-3 bottom-3 w-11 h-11 rounded-full bg-white shadow grid place-items-center hover:bg-pine hover:text-white transition">
              <span class="material-symbols-outlined" style="font-size:22px" aria-hidden="true">{{ anadido() ? 'check' : 'local_mall' }}</span>
            </button>
          }
        } @else {
          <div class="absolute inset-x-0 bottom-0 bg-white/95 backdrop-blur p-3" role="group" [attr.aria-label]="'Añadir ' + producto().nombre">
            <div class="flex justify-between items-center mb-2 gap-2">
              @if (!color()) {
                <span class="text-[11px] uppercase tracking-widest">Elige el color</span>
              } @else {
                <span class="text-[11px] uppercase tracking-widest truncate">
                  Elige tu talla
                  @if (producto().colores.length > 1) {
                    · <button (click)="color.set(null)" class="normal-case tracking-normal underline" [attr.aria-label]="'Cambiar color (' + color()!.nombre + ')'">{{ color()!.nombre }}</button>
                  }
                </span>
              }
              <button (click)="cerrar()" class="material-symbols-outlined text-ink-soft shrink-0" style="font-size:18px" aria-label="Cerrar">close</button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              @if (!color()) {
                @for (c of producto().colores; track c.nombre) {
                  <button (click)="elegirColor(c)" [title]="c.nombre" [attr.aria-label]="c.nombre"
                          class="w-9 h-9 rounded-full border-2 border-ink/20 hover:border-ink" [style.background]="c.hex"></button>
                }
              } @else {
                @for (t of producto().tallas; track t) {
                  <button (click)="anadir(t)" [disabled]="agotada(t)" [attr.aria-label]="'Talla ' + t + (agotada(t) ? ' (agotada)' : '')"
                          class="min-w-9 h-9 px-2 border border-ink/25 text-xs hover:bg-ink hover:text-white disabled:opacity-35 disabled:line-through disabled:hover:bg-transparent disabled:hover:text-ink">{{ t }}</button>
                }
              }
            </div>
          </div>
        }
      </div>

      <!-- Franja de stock -->
      @if (producto().stock <= 0) {
        <div class="bg-stone text-ink text-[10px] tracking-[0.18em] uppercase text-center py-1">Agotado</div>
      } @else if (producto().stock <= 3) {
        <div class="bg-ink text-white text-[10px] tracking-[0.18em] uppercase text-center py-1"><span aria-hidden="true">● </span>Últimas unidades</div>
      } @else if (producto().stock < 10) {
        <div class="bg-wine text-white text-[10px] tracking-[0.18em] uppercase text-center py-1"><span aria-hidden="true">● </span>Quedan menos de 10 unidades</div>
      } @else {
        <div class="py-1 text-[10px] invisible" aria-hidden="true">-</div>
      }

      <!-- Info -->
      <div class="relative px-3 sm:px-4 pt-3 pb-8 pr-10">
        <a [routerLink]="['/producto', producto().id]" class="block text-[13px] uppercase tracking-wide leading-snug hover:underline">{{ producto().nombre }}</a>
        <p class="mt-1 text-sm">
          <span [class.text-wine]="dto() > 0">{{ producto().precio | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
          @if (producto().precioAntes) {
            <span class="ml-2 text-ink-soft line-through text-xs"><span class="sr-only">Antes: </span>{{ producto().precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
          }
        </p>
        @if (producto().colores.length > 1) {
          <div class="flex gap-1.5 mt-2.5">
            @for (c of producto().colores; track c.nombre) {
              <span class="w-4 h-4 border border-ink/20" [style.background]="c.hex" [title]="c.nombre"></span>
            }
          </div>
        }
        <button (click)="favs.alternar(producto().id)" class="absolute right-3 top-3"
                [attr.aria-label]="favs.es(producto().id) ? 'Quitar de favoritos' : 'Guardar en favoritos'" [attr.aria-pressed]="favs.es(producto().id)">
          <span aria-hidden="true" class="material-symbols-outlined" style="font-size:22px"
                [style.font-variation-settings]="favs.es(producto().id) ? lleno : vacio"
                [class.text-pine]="favs.es(producto().id)">favorite</span>
        </button>
      </div>
    </div>
  `
})
export class ProductoCard {
  producto = input.required<Producto>();
  private carrito = inject(CarritoService);
  favs = inject(FavoritosService);

  lleno = "'FILL' 1";
  vacio = "'FILL' 0";
  sinFoto = signal(false);
  eligiendo = signal(false);
  anadido = signal(false);
  /** Color elegido en el añadido rápido (si el producto tiene varios, se pregunta antes de la talla). */
  color = signal<Color | null>(null);
  aviso = signal<string | null>(null);
  dto = computed(() => descuento(this.producto()));

  agotada(t: string) {
    const p = this.producto();
    return unidadesVariante(p, (this.color() ?? p.colores[0])?.nombre, t) <= 0;
  }

  rapido() {
    const p = this.producto();
    this.color.set(p.colores.length === 1 ? p.colores[0] : null);
    if (p.colores.length <= 1 && p.tallas.length === 1) this.anadir(p.tallas[0]);
    else this.eligiendo.set(true);
  }

  elegirColor(c: Color) {
    const p = this.producto();
    this.color.set(c);
    if (p.tallas.length === 1) this.anadir(p.tallas[0]);
  }

  cerrar() {
    this.eligiendo.set(false);
    this.color.set(null);
  }

  anadir(talla: string) {
    const p = this.producto();
    const c = this.color() ?? p.colores[0];
    const ok = this.carrito.anadir({
      productoId: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen, stock: unidadesVariante(p, c?.nombre, talla), talla,
      color: c?.nombre ?? '', colorHex: c?.hex ?? '#ccc', tonoA: p.tonoA, tonoB: p.tonoB,
    });
    this.cerrar();
    if (!ok) {
      this.aviso.set('Ya tienes en tu bolsa todas las unidades que quedan');
      setTimeout(() => this.aviso.set(null), 2500);
      return;
    }
    this.anadido.set(true);
    setTimeout(() => this.anadido.set(false), 1500);
  }
}
