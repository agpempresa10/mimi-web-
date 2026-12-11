import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Producto, descuento } from '../../services/tienda.service';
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
          <span class="absolute top-3 left-3 bg-ink text-white text-[10px] sm:text-[11px] tracking-[0.15em] uppercase px-2.5 py-1 pointer-events-none">
            Descuento {{ dto() }}%
          </span>
        } @else if (producto().nuevo) {
          <span class="absolute top-3 left-3 bg-white text-ink text-[10px] sm:text-[11px] tracking-[0.15em] uppercase px-2.5 py-1 pointer-events-none">
            Novedad
          </span>
        }

        <!-- Añadir rápido -->
        @if (!eligiendo()) {
          <button (click)="rapido()" [attr.aria-label]="'Añadir ' + producto().nombre + ' a la bolsa'"
                  class="absolute right-3 bottom-3 w-11 h-11 rounded-full bg-white shadow grid place-items-center hover:bg-pine hover:text-white transition">
            <span class="material-symbols-outlined" style="font-size:22px" aria-hidden="true">{{ anadido() ? 'check' : 'local_mall' }}</span>
          </button>
        } @else {
          <div class="absolute inset-x-0 bottom-0 bg-white/95 backdrop-blur p-3">
            <div class="flex justify-between items-center mb-2">
              <span class="text-[11px] uppercase tracking-widest">Elige tu talla</span>
              <button (click)="eligiendo.set(false)" class="material-symbols-outlined text-ink-soft" style="font-size:18px" aria-label="Cerrar">close</button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              @for (t of producto().tallas; track t) {
                <button (click)="anadir(t)" [attr.aria-label]="'Talla ' + t" class="min-w-9 h-9 px-2 border border-ink/25 text-xs hover:bg-ink hover:text-white">{{ t }}</button>
              }
            </div>
          </div>
        }
      </div>

      <!-- Franja de stock -->
      @if (producto().stock <= 3) {
        <div class="bg-ink text-white text-[10px] tracking-[0.18em] uppercase text-center py-1"><span aria-hidden="true">● </span>Últimas unidades</div>
      } @else if (producto().stock < 10) {
        <div class="bg-wine text-white text-[10px] tracking-[0.18em] uppercase text-center py-1"><span aria-hidden="true">● </span>Quedan menos de 10 unidades</div>
      } @else {
        <div class="py-1 text-[10px] invisible" aria-hidden="true">-</div>
      }

      <!-- Info -->
      <div class="relative px-3 sm:px-4 pt-3 pb-5 pr-10">
        <a [routerLink]="['/producto', producto().id]" class="block text-[13px] uppercase tracking-wide leading-snug hover:underline">{{ producto().nombre }}</a>
        <p class="mt-1 text-sm">
          <span [class.text-wine]="dto() > 0">{{ producto().precio | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
          @if (producto().precioAntes) {
            <span class="ml-2 text-ink-soft line-through text-xs"><span class="sr-only">Antes: </span>{{ producto().precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
          }
        </p>
        @if (producto().colores.length > 1) {
          <div class="flex gap-1.5 mt-2">
            @for (c of producto().colores; track c.nombre) {
              <span class="w-3.5 h-3.5 border border-ink/20" [style.background]="c.hex" [title]="c.nombre"></span>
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
  dto = computed(() => descuento(this.producto()));

  rapido() {
    const p = this.producto();
    if (p.tallas.length === 1) this.anadir(p.tallas[0]);
    else this.eligiendo.set(true);
  }

  anadir(talla: string) {
    const p = this.producto();
    const c = p.colores[0];
    this.carrito.anadir({
      productoId: p.id, nombre: p.nombre, precio: p.precio, imagen: p.imagen, talla,
      color: c?.nombre ?? '', colorHex: c?.hex ?? '#ccc', tonoA: p.tonoA, tonoB: p.tonoB,
    });
    this.eligiendo.set(false);
    this.anadido.set(true);
    setTimeout(() => this.anadido.set(false), 1500);
  }
}
