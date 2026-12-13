import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { CarritoService } from '../../services/carrito.service';
import { FavoritosService } from '../../services/favoritos.service';
import { Producto, TiendaService } from '../../services/tienda.service';
import { Logo } from '../logo/logo';

@Component({
  selector: 'app-header',
  imports: [RouterLink, CurrencyPipe, Logo],
  template: `
    <!-- Franja superior -->
    <div class="bg-pine text-white text-[10px] sm:text-[11px] tracking-[0.2em] uppercase">
      <div class="relative max-w-[1600px] mx-auto px-4 py-2 text-center">
        Envíos 24/48 h a península · 4,95 € <span class="hidden md:inline">&nbsp;·&nbsp; Pago con tarjeta, Bizum o transferencia</span>
        <div class="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 items-center gap-3">
          <a [href]="mapa" target="_blank" rel="noopener" aria-label="Cómo llegar" class="flex hover:opacity-70">
            <span class="material-symbols-outlined" style="font-size:17px">location_on</span>
          </a>
          <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener" aria-label="Instagram" class="hover:opacity-70">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/>
            </svg>
          </a>
          <a href="https://www.tiktok.com/@mimi_modaycomplementos" target="_blank" rel="noopener" aria-label="TikTok" class="hover:opacity-70">
            <svg viewBox="0 0 24 24" class="w-[15px] h-[15px]" fill="currentColor" aria-hidden="true">
              <path d="M16.6 3c.4 2.1 1.7 3.6 3.9 3.8v3.1c-1.5.1-2.8-.4-3.9-1.1v6.4c0 3.5-2.6 5.8-5.8 5.8-3.4 0-5.8-2.6-5.8-5.7 0-3.4 2.9-6 6.6-5.6v3.2c-.4-.1-.7-.2-1-.2-1.4 0-2.5 1.1-2.5 2.6 0 1.4 1.1 2.5 2.5 2.5 1.6 0 2.6-1 2.6-2.9V3h3.4z"/>
            </svg>
          </a>
        </div>
      </div>
    </div>

    <header class="sticky top-0 z-40" (mouseleave)="mega.set(false)">
      <div class="bg-blush">
        <div class="max-w-[1600px] mx-auto px-4 lg:px-10 h-20 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <!-- Izquierda: menú -->
          <div class="flex items-center">
            <button class="xl:hidden material-symbols-outlined" (click)="menuAbierto.set(!menuAbierto())" aria-label="Menú">
              {{ menuAbierto() ? 'close' : 'menu' }}
            </button>
            <nav class="hidden xl:flex items-center gap-5 text-[12px] uppercase tracking-[0.15em]">
              <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="font-semibold hover:text-pine" (mouseenter)="mega.set(false)">Ofertas</a>
              <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="hover:text-pine" (mouseenter)="mega.set(false)">Novedades</a>
              <button class="uppercase tracking-[0.15em] hover:text-pine flex items-center gap-0.5" (mouseenter)="mega.set(true)" (click)="mega.set(!mega())">
                Tienda <span class="material-symbols-outlined" style="font-size:18px">expand_more</span>
              </button>
              <a routerLink="/tienda" [queryParams]="{ categoria: 'Conjuntos' }" class="hover:text-pine" (mouseenter)="mega.set(false)">Outfit completo</a>
              <a routerLink="/" fragment="sobre" class="hover:text-pine" (mouseenter)="mega.set(false)">Sobre nosotras</a>
            </nav>
          </div>

          <!-- Centro: logo -->
          <a routerLink="/" class="outline-none whitespace-nowrap">
            <span class="xl:hidden"><app-logo /></span>
            <span class="hidden xl:inline"><app-logo [completo]="true" /></span>
          </a>

          <!-- Derecha: buscador, favoritos, bolsa -->
          <div class="flex items-center justify-end gap-3 sm:gap-4">
            <label class="hidden md:flex items-center gap-2 border border-ink/40 px-3 h-10 w-56 focus-within:border-ink bg-white/30">
              <span class="material-symbols-outlined text-ink-soft" style="font-size:20px">search</span>
              <input #q type="search" placeholder="Buscar... vestidos, botas" (keyup.enter)="buscar(q.value); q.value=''"
                     class="bg-transparent border-0 p-0 text-xs uppercase tracking-widest placeholder:text-ink-soft focus:ring-0 w-full">
            </label>
            <button class="md:hidden material-symbols-outlined" (click)="buscarMovil.set(!buscarMovil())" aria-label="Buscar">search</button>
            <a routerLink="/favoritos" class="relative flex hover:text-pine" aria-label="Favoritos">
              <span class="material-symbols-outlined">favorite</span>
              @if (favs.cantidad() > 0) {
                <span class="absolute -top-1 -right-2 bg-pine text-white text-[10px] rounded-full w-5 h-5 grid place-items-center">{{ favs.cantidad() }}</span>
              }
            </a>
            <a routerLink="/carrito" class="relative flex hover:text-pine" aria-label="Bolsa">
              <span class="material-symbols-outlined">local_mall</span>
              @if (carrito.cantidad() > 0) {
                <span class="absolute -top-1 -right-2 bg-ink text-white text-[10px] rounded-full w-5 h-5 grid place-items-center">{{ carrito.cantidad() }}</span>
              }
            </a>
          </div>
        </div>

        @if (buscarMovil()) {
          <div class="md:hidden px-4 pb-3">
            <input #qm type="search" placeholder="Buscar..." (keyup.enter)="buscar(qm.value)"
                   class="w-full border border-ink/40 bg-white/60 h-10 px-3 text-sm focus:ring-0 focus:border-ink">
          </div>
        }
      </div>

      <!-- Menú grande (escritorio) -->
      @if (mega()) {
        <div class="hidden xl:block absolute inset-x-0 top-full bg-white border-t border-stone shadow-lg">
          <div class="max-w-[1600px] mx-auto px-10 py-10 grid grid-cols-[1fr_1fr_auto] gap-10">
            <div class="grid grid-cols-[180px_1fr] gap-y-8 text-[13px] uppercase tracking-[0.15em]">
              <p class="text-ink-soft">|01| Novedades</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="block hover:text-pine">Nueva colección</a>
                <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="block hover:text-pine">Ofertas</a>
              </div>
              <p class="text-ink-soft">|02| Colección</p>
              <div class="space-y-3">
                <a routerLink="/tienda" class="block hover:text-pine">Ver todo</a>
                @for (c of colecciones; track c) {
                  <a routerLink="/tienda" [queryParams]="{ categoria: c }" class="block hover:text-pine">{{ c }}</a>
                }
              </div>
            </div>
            <div class="grid grid-cols-[180px_1fr] gap-y-8 text-[13px] uppercase tracking-[0.15em] content-start">
              <p class="text-ink-soft">|03| Calzado</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'Calzado' }" class="block hover:text-pine">Ver todo</a>
                @for (t of tiposCalzado; track t) {
                  <a routerLink="/tienda" [queryParams]="{ categoria: 'Calzado', tipo: t }" class="block hover:text-pine">{{ t }}</a>
                }
              </div>
              <p class="text-ink-soft">|04| Accesorios</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'Bolsos' }" class="block hover:text-pine">Bolsos</a>
              </div>
              <p class="text-ink-soft">|05| MiMi Kids</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="block hover:text-pine">Ver todo</a>
              </div>
            </div>
            <div class="flex gap-5">
              @for (p of destacados(); track p.id) {
                <a [routerLink]="['/producto', p.id]" class="w-56 group">
                  <div class="aspect-[3/4] overflow-hidden bg-stone">
                    <img [src]="p.imagen" [alt]="p.nombre" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                  </div>
                  <p class="mt-3 text-[13px] uppercase tracking-wide">{{ p.nombre }}</p>
                  <p class="text-sm">
                    @if (p.precioAntes) { <span class="line-through text-wine/70 mr-1">{{ p.precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</span> }
                    <span [class.text-wine]="p.precioAntes">{{ p.precio | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
                  </p>
                </a>
              }
            </div>
          </div>
        </div>
      }

      <!-- Franja negra de ofertas -->
      <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="block bg-ink text-white text-center py-3 px-4">
        <span class="font-display text-lg sm:text-xl tracking-wide uppercase">Descuentos hasta 20%</span>
        <span class="hidden sm:inline ml-3 text-[10px] tracking-[0.2em] uppercase text-white/70">*En artículos seleccionados</span>
      </a>

      <!-- Menú móvil -->
      @if (menuAbierto()) {
        <nav class="xl:hidden bg-white border-b border-stone px-5 py-5 flex flex-col gap-4 text-sm uppercase tracking-widest max-h-[70vh] overflow-y-auto">
          <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="font-semibold">Ofertas</a>
          <a routerLink="/tienda" [queryParams]="{ novedades: 1 }">Novedades</a>
          <a routerLink="/tienda">Ver todo</a>
          @for (c of coleccionesMovil; track c) {
            <a routerLink="/tienda" [queryParams]="{ categoria: c }">{{ c }}</a>
          }
          <a routerLink="/tienda" [queryParams]="{ categoria: 'Conjuntos' }">Outfit completo</a>
          <a routerLink="/" fragment="sobre">Sobre nosotras</a>
          <a routerLink="/favoritos">Favoritos</a>
          <div class="flex gap-5 pt-2 normal-case tracking-normal text-ink-soft">
            <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener">Instagram</a>
            <a href="https://www.tiktok.com/@mimi_modaycomplementos" target="_blank" rel="noopener">TikTok</a>
            <a [href]="mapa" target="_blank" rel="noopener">Cómo llegar</a>
          </div>
        </nav>
      }
    </header>
  `
})
export class Header implements OnInit {
  carrito = inject(CarritoService);
  favs = inject(FavoritosService);
  private tienda = inject(TiendaService);
  private router = inject(Router);

  menuAbierto = signal(false);
  mega = signal(false);
  buscarMovil = signal(false);
  destacados = signal<Producto[]>([]);

  colecciones = ['Ropa', 'Conjuntos', 'Abrigos y chaquetas'];
  coleccionesMovil = ['Ropa', 'Conjuntos', 'Abrigos y chaquetas', 'Calzado', 'Bolsos', 'MiMi Kids'];
  tiposCalzado = ['Botas', 'Bailarinas', 'Sandalias'];

  // Cambia esto por la dirección exacta de la tienda cuando la tengas
  mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('MiMi moda y complementos');

  constructor() {
    this.router.events.subscribe(e => {
      if (e instanceof NavigationEnd) {
        this.menuAbierto.set(false);
        this.mega.set(false);
        this.buscarMovil.set(false);
      }
    });
  }

  ngOnInit() {
    this.tienda.productos(undefined, true).subscribe({
      next: p => this.destacados.set(p.filter(x => x.imagen).slice(0, 2)),
      error: () => {},
    });
  }

  buscar(texto: string) {
    const q = texto.trim();
    if (q) this.router.navigate(['/tienda'], { queryParams: { q } });
  }
}
