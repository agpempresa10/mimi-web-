import { Component, ElementRef, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { CarritoService } from '../../services/carrito.service';
import { FavoritosService } from '../../services/favoritos.service';
import { AuthService } from '../../services/auth.service';
import { CATEGORIAS, Producto, TIENDA_FISICA, TiendaService } from '../../services/tienda.service';
import { enlaceContacto } from '../../services/contacto';
import { Logo } from '../logo/logo';

@Component({
  selector: 'app-header',
  imports: [RouterLink, CurrencyPipe, Logo],
  template: `
    <header class="sticky top-0 z-40" (mouseleave)="mega.set(false)">
      <div class="bg-blush border-b border-pine/15">
        <div class="max-w-[1600px] mx-auto px-4 lg:px-10 h-20 xl:h-24 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <!-- Izquierda: menú -->
          <div class="flex items-center">
            <button class="lg:hidden material-symbols-outlined w-10 h-10 -ml-2 grid place-items-center" (click)="menuAbierto.set(!menuAbierto())"
                    [attr.aria-label]="menuAbierto() ? 'Cerrar menú' : 'Abrir menú'" [attr.aria-expanded]="menuAbierto()" aria-controls="menu-movil">
              {{ menuAbierto() ? 'close' : 'menu' }}
            </button>
            <button class="md:hidden lg:hidden material-symbols-outlined w-10 h-10 grid place-items-center" (click)="buscarMovil.set(!buscarMovil())" aria-label="Buscar">search</button>
            <nav class="hidden lg:flex items-center gap-5 xl:gap-6 text-[12px] xl:text-[13px] uppercase tracking-[0.15em] text-ink" aria-label="Principal">
              <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="relative hover:text-pine transition-colors after:absolute after:left-0 after:-bottom-1.5 after:h-px after:w-0 after:bg-pine after:transition-all after:duration-300 hover:after:w-full whitespace-nowrap" (mouseenter)="mega.set(false)">Novedades</a>
              <button class="uppercase tracking-[0.18em] hover:text-pine flex items-center gap-0.5 transition-colors" (mouseenter)="mega.set(true)" (click)="mega.set(!mega())"
                      [attr.aria-expanded]="mega()">
                Tienda <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">expand_more</span>
              </button>
              <a routerLink="/opiniones" class="relative hover:text-pine transition-colors after:absolute after:left-0 after:-bottom-1.5 after:h-px after:w-0 after:bg-pine after:transition-all after:duration-300 hover:after:w-full whitespace-nowrap" (mouseenter)="mega.set(false)"><span class="block text-center leading-[1.25] text-[10px] xl:text-[11px]">Valoraciones<br>y opiniones</span></a>
              <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="relative hover:text-pine transition-colors after:absolute after:left-0 after:-bottom-1.5 after:h-px after:w-0 after:bg-pine after:transition-all after:duration-300 hover:after:w-full whitespace-nowrap" (mouseenter)="mega.set(false)">MiMi Kids</a>
              <a routerLink="/sobre-nosotras" class="relative hover:text-pine transition-colors after:absolute after:left-0 after:-bottom-1.5 after:h-px after:w-0 after:bg-pine after:transition-all after:duration-300 hover:after:w-full whitespace-nowrap" (mouseenter)="mega.set(false)">Sobre nosotros</a>
            </nav>
          </div>

          <!-- Centro: logo -->
          <a routerLink="/" class="whitespace-nowrap rounded" aria-label="MiMi moda y complementos, ir al inicio">
            <span class="xl:hidden"><app-logo /></span>
            <span class="hidden xl:inline"><app-logo [completo]="true" [grande]="true" /></span>
          </a>

          <!-- Derecha: buscador, favoritos, bolsa -->
          <div class="flex items-center justify-end gap-3 sm:gap-4">
            <!-- Pago seguro (solo pantallas anchas) -->
            <div class="hidden xl:flex flex-col items-center mr-6 text-ink">
              <span class="flex items-center gap-1 text-[11px] uppercase tracking-[0.18em]">
                <span class="material-symbols-outlined" style="font-size:15px" aria-hidden="true">lock</span> Pago 100% seguro
              </span>
              <span class="mt-2 flex items-end gap-5" aria-label="Formas de pago: tarjeta Visa, Klarna y SeQura">
                <span class="flex flex-col items-center gap-1">
                  <span class="h-7 flex items-center"><img src="/img/pagos/visa.png" alt="Visa" class="h-6 w-auto" width="37" height="24"></span>
                  <span class="text-[9px] uppercase tracking-[0.25em] text-ink-soft pl-[0.25em]">Tarjeta</span>
                </span>
                <span class="flex flex-col items-center gap-1">
                  <span class="h-7 flex items-center"><img src="/img/pagos/klarna.png" alt="Klarna" class="h-7 w-auto rounded-md" width="28" height="28"></span>
                  <span class="text-[9px] uppercase tracking-[0.25em] text-ink-soft pl-[0.25em]">Klarna</span>
                </span>
                <span class="flex flex-col items-center gap-1">
                  <span class="h-7 flex items-center"><img src="/img/pagos/sequra.png" alt="SeQura" class="h-[18px] w-auto" width="78" height="18"></span>
                  <span class="text-[9px] uppercase tracking-[0.25em] text-ink-soft pl-[0.25em]">SeQura</span>
                </span>
              </span>
            </div>
            @if (buscarAbierto()) {
              <label class="hidden md:flex items-center border-b border-ink h-10 w-56">
                <span class="sr-only">Buscar en la tienda</span>
                <input #q type="search" placeholder="Buscar..." (keyup.enter)="buscar(q.value); q.value=''; buscarAbierto.set(false)"
                       (keyup.escape)="buscarAbierto.set(false)" (blur)="!q.value && buscarAbierto.set(false)"
                       class="bg-transparent border-0 p-0 text-xs uppercase tracking-widest placeholder:text-ink-soft focus:ring-0 w-full">
              </label>
            }
            <button class="hidden md:flex hover:text-pine transition-colors" (mousedown)="$event.preventDefault()" (click)="buscarAbierto.set(!buscarAbierto())" aria-label="Buscar">
              <span class="material-symbols-outlined" aria-hidden="true">search</span>
            </button>
            @if (auth.usuario(); as u) {
              <a [routerLink]="auth.esAdmin() ? '/admin' : '/cuenta'" class="flex hover:opacity-80" [attr.aria-label]="(auth.esAdmin() ? 'Panel de administración, ' : 'Mi cuenta, ') + u.nombre" [title]="auth.esAdmin() ? 'Panel de administración' : 'Mi cuenta'">
                <span class="w-8 h-8 rounded-full bg-pine text-white grid place-items-center text-sm font-medium" aria-hidden="true">{{ auth.inicial() }}</span>
              </a>
            } @else {
              <button type="button" (click)="auth.abrir('login')" class="flex hover:text-pine" aria-label="Iniciar sesión o crear cuenta" title="Iniciar sesión">
                <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>
              </button>
            }
            <a routerLink="/favoritos" class="relative flex hover:text-pine" [attr.aria-label]="'Favoritos, ' + favs.cantidad()">
              <span class="material-symbols-outlined" aria-hidden="true">favorite</span>
              @if (favs.cantidad() > 0) {
                <span class="absolute -top-1 -right-2 bg-pine text-white text-[10px] rounded-full w-5 h-5 grid place-items-center">{{ favs.cantidad() }}</span>
              }
            </a>
            <a routerLink="/carrito" class="relative flex hover:text-pine"
               [attr.aria-label]="'Bolsa, ' + carrito.cantidad() + (carrito.cantidad() === 1 ? ' artículo' : ' artículos')">
              <span class="material-symbols-outlined" aria-hidden="true" [class.animate-bote]="bote()">local_mall</span>
              @if (carrito.cantidad() > 0) {
                <span class="absolute -top-1 -right-2 bg-ink text-white text-[10px] rounded-full w-5 h-5 grid place-items-center">{{ carrito.cantidad() }}</span>
              }
            </a>
          </div>
        </div>

        @if (buscarMovil()) {
          <div class="md:hidden px-4 pb-3">
            <input #qm type="search" placeholder="Buscar..." aria-label="Buscar en la tienda" (keyup.enter)="buscar(qm.value)"
                   class="w-full border border-ink/40 bg-white/60 h-10 px-3 text-sm focus:ring-0 focus:border-ink">
          </div>
        }
      </div>

      <!-- Menú grande (escritorio) -->
      @if (mega()) {
        <div class="hidden lg:block absolute inset-x-0 top-full bg-white border-t border-stone shadow-lg">
          <div class="max-w-[1600px] mx-auto px-10 py-10 grid grid-cols-[1fr_1fr_auto] gap-10">
            <div class="grid grid-cols-[180px_1fr] gap-y-8 text-[13px] uppercase tracking-[0.15em]">
              <p class="text-ink-soft">|01| Novedades</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="block hover:text-pine">Nueva colección</a>
                <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="block hover:text-pine">Ofertas</a>
              </div>
              <p class="text-ink-soft">|02| Ropa</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'Ropa' }" class="block hover:text-pine">Ver todo</a>
                @for (t of tiposRopa; track t) {
                  <a routerLink="/tienda" [queryParams]="{ categoria: 'Ropa', tipo: t }" class="block hover:text-pine">{{ t }}</a>
                }
              </div>
              <p class="text-ink-soft">|03| Outfit completo</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'Ropa', tipo: 'Conjuntos' }" class="block hover:text-pine">Ver todos los outfits</a>
              </div>
              <p class="text-ink-soft">|04| MiMi</p>
              <div class="space-y-3">
                <a routerLink="/sobre-nosotras" class="block hover:text-pine">Sobre nosotros</a>
                <a [href]="mapa" target="_blank" rel="noopener" class="block hover:text-pine">Visítanos en tienda</a>
              </div>
            </div>
            <div class="grid grid-cols-[180px_1fr] gap-y-8 text-[13px] uppercase tracking-[0.15em] content-start">
              <p class="text-ink-soft">|05| Calzado</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'Calzado' }" class="block hover:text-pine">Ver todo</a>
                @for (t of tiposCalzado; track t) {
                  <a routerLink="/tienda" [queryParams]="{ categoria: 'Calzado', tipo: t }" class="block hover:text-pine">{{ t }}</a>
                }
              </div>
              <p class="text-ink-soft">|06| Accesorios</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'Bolsos' }" class="block hover:text-pine">Bolsos</a>
                <a routerLink="/tienda" [queryParams]="{ categoria: 'Complementos' }" class="block hover:text-pine">Complementos</a>
              </div>
              <p class="text-ink-soft">|07| MiMi Kids</p>
              <div class="space-y-3">
                <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="block hover:text-pine">Ver todo</a>
                @for (t of tiposKids; track t) {
                  <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids', tipo: t }" class="block hover:text-pine">{{ t }}</a>
                }
              </div>
            </div>
            <div class="flex gap-5">
              @for (p of destacados(); track p.id) {
                <a [routerLink]="['/producto', p.id]" class="w-56 group">
                  <div class="aspect-[3/4] overflow-hidden bg-stone">
                    <img [src]="p.imagen" alt="" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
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
      <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="block bg-ink text-white text-center py-2 px-4 hover:bg-wine transition-colors">
        <span class="font-display text-base sm:text-lg tracking-[0.12em] uppercase">Descuentos hasta {{ tienda.descuentoMax() }}%</span>
      </a>

      <!-- Menú móvil -->
      @if (menuAbierto()) {
        <nav id="menu-movil" aria-label="Menú móvil" class="lg:hidden bg-white border-b border-stone px-5 py-5 flex flex-col gap-4 text-sm uppercase tracking-widest max-h-[70vh] overflow-y-auto">
          <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="font-semibold">Ofertas</a>
          <a routerLink="/tienda" [queryParams]="{ novedades: 1 }">Novedades</a>
          <a routerLink="/tienda" [queryParams]="{ categoria: 'Ropa', tipo: 'Conjuntos' }">Outfit completo</a>
          <a routerLink="/tienda">Ver todo</a>
          @for (c of coleccionesMovil; track c) {
            <a routerLink="/tienda" [queryParams]="{ categoria: c }">{{ c }}</a>
          }
          <a routerLink="/opiniones">Valoraciones y opiniones</a>
          <a routerLink="/favoritos">Favoritos</a>
          @if (auth.usuario()) {
            <a routerLink="/cuenta">Mi cuenta</a>
            @if (auth.esAdmin()) { <a routerLink="/admin">Administración</a> }
          } @else {
            <button type="button" class="text-left uppercase tracking-[inherit]" (click)="menuAbierto.set(false); auth.abrir('login')">Iniciar sesión / Crear cuenta</button>
          }
          <a routerLink="/sobre-nosotras">Sobre nosotros</a>
          <div class="flex gap-5 pt-2 normal-case tracking-normal text-ink-soft">
            <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener">Instagram</a>
            <a href="https://www.tiktok.com/@mimi_modaycomplementos" target="_blank" rel="noopener">TikTok</a>
            <a [href]="mapa" target="_blank" rel="noopener">Cómo llegar</a>
            <a [href]="whatsapp" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </nav>
      }
    </header>
  `
})
export class Header implements OnInit {
  carrito = inject(CarritoService);
  favs = inject(FavoritosService);
  auth = inject(AuthService);
  tienda = inject(TiendaService);
  private router = inject(Router);

  menuAbierto = signal(false);
  mega = signal(false);
  buscarMovil = signal(false);
  buscarAbierto = signal(false);
  private campo = viewChild<ElementRef<HTMLInputElement>>('q');
  destacados = signal<Producto[]>([]);

  coleccionesMovil = CATEGORIAS;
  get tiposRopa() { return this.tienda.tipos()['Ropa'] ?? []; }
  get tiposCalzado() { return this.tienda.tipos()['Calzado'] ?? []; }
  get tiposKids() { return this.tienda.tipos()['MiMi Kids'] ?? []; }
  mapa = TIENDA_FISICA.mapa;
  whatsapp = enlaceContacto();

  /** Pequeña animación de la bolsa al añadir un producto. */
  bote = signal(false);

  constructor() {
    this.router.events.subscribe(e => {
      if (e instanceof NavigationEnd) {
        this.menuAbierto.set(false);
        this.mega.set(false);
        this.buscarMovil.set(false);
        this.buscarAbierto.set(false);
      }
    });
    effect(() => { if (this.buscarAbierto()) this.campo()?.nativeElement.focus(); });
    let primera = true;
    effect(() => {
      this.carrito.ultimoAnadido();
      if (primera) { primera = false; return; }
      this.bote.set(false);
      requestAnimationFrame(() => this.bote.set(true));
      setTimeout(() => this.bote.set(false), 700);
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
