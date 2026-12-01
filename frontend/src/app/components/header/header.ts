import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { CarritoService } from '../../services/carrito.service';
import { Logo } from '../logo/logo';

@Component({
  selector: 'app-header',
  imports: [RouterLink, Logo],
  template: `
    <div class="bg-pine text-white text-center text-[11px] sm:text-xs tracking-wider sm:tracking-widest uppercase py-2 px-3">
      Envíos 24/48 h a península · Pago 100% seguro
    </div>
    <header class="sticky top-0 z-40 bg-paper/95 backdrop-blur border-b border-stone">
      <div class="max-w-7xl mx-auto px-5 h-20 flex items-center justify-between">
        <button class="md:hidden material-symbols-outlined w-10 h-10 -ml-2 grid place-items-center" (click)="menuAbierto.set(!menuAbierto())"
                [attr.aria-label]="menuAbierto() ? 'Cerrar menú' : 'Abrir menú'" [attr.aria-expanded]="menuAbierto()" aria-controls="menu-movil">
          {{ menuAbierto() ? 'close' : 'menu' }}
        </button>

        <nav class="hidden md:flex items-center gap-7 text-sm uppercase tracking-widest" aria-label="Principal">
          <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="hover:text-pine">Novedades</a>
          <a routerLink="/tienda" [queryParams]="{ categoria: 'Ropa' }" class="hover:text-pine">Ropa</a>
          <a routerLink="/tienda" [queryParams]="{ categoria: 'Conjuntos' }" class="hover:text-pine">Conjuntos</a>
          <a routerLink="/tienda" [queryParams]="{ categoria: 'Calzado' }" class="hover:text-pine">Calzado</a>
          <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="hover:text-pine">MiMi Kids</a>
        </nav>

        <a routerLink="/" aria-label="MiMi moda y complementos, ir al inicio" class="outline-none focus-visible:ring-2 focus-visible:ring-pine/40 rounded absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
          <span class="xl:hidden"><app-logo /></span>
          <span class="hidden xl:inline"><app-logo [completo]="true" /></span>
        </a>

        <div class="flex items-center gap-4">
          <div class="flex items-center gap-3 sm:gap-4">
            <a [href]="mapa" target="_blank" rel="noopener" aria-label="Cómo llegar" title="Cómo llegar"
               class="hover:text-pine flex">
              <span class="material-symbols-outlined" style="font-size:24px" aria-hidden="true">location_on</span>
            </a>
            <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener"
               aria-label="Instagram" title="Instagram" class="hover:text-pine">
              <svg viewBox="0 0 24 24" class="w-[21px] h-[21px]" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/>
              </svg>
            </a>
            <a href="https://www.tiktok.com/@mimi_modaycomplementos" target="_blank" rel="noopener"
               aria-label="TikTok" title="TikTok" class="hover:text-pine">
              <svg viewBox="0 0 24 24" class="w-[20px] h-[20px]" fill="currentColor" aria-hidden="true">
                <path d="M16.6 3c.4 2.1 1.7 3.6 3.9 3.8v3.1c-1.5.1-2.8-.4-3.9-1.1v6.4c0 3.5-2.6 5.8-5.8 5.8-3.4 0-5.8-2.6-5.8-5.7 0-3.4 2.9-6 6.6-5.6v3.2c-.4-.1-.7-.2-1-.2-1.4 0-2.5 1.1-2.5 2.6 0 1.4 1.1 2.5 2.5 2.5 1.6 0 2.6-1 2.6-2.9V3h3.4z"/>
              </svg>
            </a>
          </div>
          <a routerLink="/carrito" class="relative flex items-center gap-1 hover:text-pine"
             [attr.aria-label]="'Carrito, ' + carrito.cantidad() + (carrito.cantidad() === 1 ? ' artículo' : ' artículos')">
            <span class="material-symbols-outlined" aria-hidden="true" [class.animate-bote]="bote()">shopping_bag</span>
            @if (carrito.cantidad() > 0) {
              <span class="absolute -top-1 -right-2 bg-pine text-white text-[10px] rounded-full min-w-5 h-5 px-1 grid place-items-center" aria-hidden="true">
                {{ carrito.cantidad() }}
              </span>
            }
          </a>
        </div>
      </div>

      @if (menuAbierto()) {
        <nav id="menu-movil" class="md:hidden border-t border-stone px-5 py-4 flex flex-col gap-4 text-sm uppercase tracking-widest bg-paper" aria-label="Menú móvil">
          <a routerLink="/tienda" [queryParams]="{ novedades: 1 }">Novedades</a>
          <a routerLink="/tienda">Todo</a>
          @for (c of categorias; track c) {
            <a routerLink="/tienda" [queryParams]="{ categoria: c }">{{ c }}</a>
          }
          <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener">Instagram</a>
          <a href="https://www.tiktok.com/@mimi_modaycomplementos" target="_blank" rel="noopener">TikTok</a>
          <a [href]="mapa" target="_blank" rel="noopener">Cómo llegar</a>
        </nav>
      }
    </header>
  `
})
export class Header {
  carrito = inject(CarritoService);
  menuAbierto = signal(false);
  // Cambia esto por la dirección exacta de la tienda cuando la tengas
  mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('MiMi moda y complementos');
  categorias = ['Ropa', 'Conjuntos', 'Abrigos y chaquetas', 'Calzado', 'Bolsos', 'MiMi Kids'];

  /** Pequeña animación del icono del carrito al añadir un producto. */
  bote = signal(false);

  constructor(router: Router) {
    router.events.subscribe(e => {
      if (e instanceof NavigationEnd) this.menuAbierto.set(false);
    });
    let primera = true;
    effect(() => {
      this.carrito.ultimoAnadido();
      if (primera) { primera = false; return; }
      this.bote.set(false);
      requestAnimationFrame(() => this.bote.set(true));
      setTimeout(() => this.bote.set(false), 700);
    });
  }
}
