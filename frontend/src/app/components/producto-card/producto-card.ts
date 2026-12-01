import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Producto } from '../../services/tienda.service';

@Component({
  selector: 'app-producto-card',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <a [routerLink]="['/producto', producto().id]" class="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/50 focus-visible:ring-offset-4 focus-visible:ring-offset-paper">
      <div class="relative aspect-[3/4] overflow-hidden rounded-2xl"
           [style.background]="'linear-gradient(160deg,' + producto().tonoA + ',' + producto().tonoB + ')'">
        @if (producto().imagen && !sinFoto()) {
          <img [src]="producto().imagen" [alt]="producto().nombre" (error)="sinFoto.set(true)" loading="lazy" decoding="async"
               class="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
        } @else {
        <span aria-hidden="true" class="material-symbols-outlined absolute inset-0 grid place-items-center text-white/50 transition-transform duration-500 group-hover:scale-110"
              style="font-size:96px; font-variation-settings:'wght' 200">checkroom</span>
        }
        @if (producto().nuevo) {
          <span class="absolute top-3 left-3 bg-white text-pine text-[10px] uppercase tracking-widest px-2 py-1 rounded-full">Novedad</span>
        }
        @if (producto().precioAntes) {
          <span class="absolute top-3 right-3 bg-clay text-white text-[10px] uppercase tracking-widest px-2 py-1 rounded-full">Oferta</span>
        }
      </div>
      <div class="mt-3 flex justify-between gap-3 text-sm">
        <div>
          <p class="font-medium">{{ producto().nombre }}</p>
          <div class="flex gap-1 mt-2" [attr.aria-label]="'Colores: ' + nombresColores()">
            @for (c of producto().colores; track c.nombre) {
              <span class="w-3 h-3 rounded-full border border-ink/20" [style.background]="c.hex" [title]="c.nombre"></span>
            }
          </div>
        </div>
        <div class="text-right whitespace-nowrap">
          <p [class.text-clay]="producto().precioAntes">{{ producto().precio | currency: 'EUR' : 'symbol' : '1.2-2' }}</p>
          @if (producto().precioAntes) {
            <p class="text-ink-soft line-through text-xs"><span class="sr-only">Antes: </span>{{ producto().precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</p>
          }
        </div>
      </div>
    </a>
  `
})
export class ProductoCard {
  producto = input.required<Producto>();
  sinFoto = signal(false);
  nombresColores = computed(() => this.producto().colores.map(c => c.nombre).join(', '));
}
