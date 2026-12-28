import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { Header } from './components/header/header';
import { Footer } from './components/footer/footer';
import { AuthModal } from './components/auth-modal/auth-modal';
import { enlaceContacto, hayWhatsapp } from './services/contacto';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Header, Footer, AuthModal],
  template: `
    <a href="#contenido" class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:rounded-full focus:shadow">
      Saltar al contenido
    </a>
    <app-header />
    <main id="contenido" class="min-h-[70vh]" tabindex="-1"><router-outlet /></main>
    <app-footer />
    <app-auth-modal />

    <!-- Bola flotante con menú rápido -->
    @if (menu()) {
      <div class="fixed inset-0 z-40" (click)="menu.set(false)" aria-hidden="true"></div>
    }
    <div class="fixed z-50 right-4 bottom-4 sm:right-6 sm:bottom-6 flex flex-col items-end gap-3">
      @if (menu()) {
        <nav aria-label="Acceso rápido" class="w-56 bg-paper border border-blush rounded-2xl shadow-2xl overflow-hidden text-sm uppercase tracking-[0.18em]">
          <a routerLink="/" class="block px-5 py-3 hover:bg-blush transition-colors" (click)="menu.set(false)">Inicio</a>
          <a routerLink="/" fragment="opiniones" class="block px-5 py-3 border-t border-blush/60 hover:bg-blush transition-colors" (click)="menu.set(false)">Opiniones</a>
          <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="block px-5 py-3 border-t border-blush/60 hover:bg-blush transition-colors" (click)="menu.set(false)">Novedades</a>
          <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="block px-5 py-3 border-t border-blush/60 hover:bg-blush transition-colors" (click)="menu.set(false)">Ofertas</a>
          <a routerLink="/tienda" class="block px-5 py-3 border-t border-blush/60 hover:bg-blush transition-colors" (click)="menu.set(false)">Todo</a>
          <a [href]="enlace" target="_blank" rel="noopener" class="block px-5 py-3 border-t border-blush/60 bg-blush/40 hover:bg-blush transition-colors normal-case tracking-normal" (click)="menu.set(false)">
            {{ whatsapp ? 'Escríbenos por WhatsApp' : 'Escríbenos por Instagram' }}
          </a>
        </nav>
      }
      <button type="button" (click)="menu.set(!menu())" [attr.aria-expanded]="menu()" aria-label="Menú rápido"
              class="w-[72px] h-[72px] rounded-full shadow-xl ring-2 ring-white hover:scale-105 transition overflow-hidden bg-white">
        <img src="/img/bola-mimi.png" alt="" class="w-full h-full object-cover" width="72" height="72">
      </button>
    </div>
  `
})
export class App {
  enlace = enlaceContacto();
  whatsapp = hayWhatsapp;
  menu = signal(false);

  constructor(router: Router) {
    router.events.subscribe(e => { if (e instanceof NavigationEnd) this.menu.set(false); });
  }
}
