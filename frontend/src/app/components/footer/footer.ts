import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../logo/logo';
import { MetodosPago } from '../metodos-pago/metodos-pago';
import { CATEGORIAS, TIENDA_FISICA } from '../../services/tienda.service';
import { enlaceContacto } from '../../services/contacto';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Logo, MetodosPago],
  template: `
    <footer class="bg-pine-dark text-white mt-24">
      <div class="max-w-7xl mx-auto px-5 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <app-logo [completo]="true" [grande]="true" [claro]="true" />
          <p class="mt-4 text-white/90 max-w-sm text-sm">MiMi &amp; MiMi Kids. Moda para cada etapa, estilo para cada historia: moda de mujer, calzado, bolsos, complementos y moda infantil.</p>
          <div class="mt-5 flex gap-4">
            <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener" class="hover:text-white/70" aria-label="Instagram">
              <svg viewBox="0 0 24 24" class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/>
              </svg>
            </a>
            <a href="https://www.tiktok.com/@mimi_modaycomplementos" target="_blank" rel="noopener" class="hover:text-white/70" aria-label="TikTok">
              <svg viewBox="0 0 24 24" class="w-6 h-6" fill="currentColor" aria-hidden="true">
                <path d="M16.6 3c.4 2.1 1.7 3.6 3.9 3.8v3.1c-1.5.1-2.8-.4-3.9-1.1v6.4c0 3.5-2.6 5.8-5.8 5.8-3.4 0-5.8-2.6-5.8-5.7 0-3.4 2.9-6 6.6-5.6v3.2c-.4-.1-.7-.2-1-.2-1.4 0-2.5 1.1-2.5 2.6 0 1.4 1.1 2.5 2.5 2.5 1.6 0 2.6-1 2.6-2.9V3h3.4z"/>
              </svg>
            </a>
          </div>
        </div>
        <nav class="text-sm space-y-2" aria-label="Categorías">
          <p class="uppercase tracking-widest text-white/85 text-xs mb-3">Tienda</p>
          <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="block hover:underline">Novedades</a>
          @for (c of categorias; track c) {
            <a routerLink="/tienda" [queryParams]="{ categoria: c }" class="block hover:underline">{{ c }}</a>
          }
        </nav>
        <nav class="text-sm space-y-2" aria-label="Ayuda">
          <p class="uppercase tracking-widest text-white/85 text-xs mb-3">Ayuda</p>
          <a routerLink="/sobre-nosotras" class="block hover:underline">Sobre nosotras</a>
          <a routerLink="/envios-y-devoluciones" class="block hover:underline">Envíos y devoluciones</a>
          <a routerLink="/condiciones-de-venta" class="block hover:underline">Condiciones de venta</a>
          <a routerLink="/favoritos" class="block hover:underline">Mis favoritos</a>
          <a routerLink="/carrito" class="block hover:underline">Mi bolsa</a>
        </nav>
        <div class="text-sm space-y-2">
          <p class="uppercase tracking-widest text-white/85 text-xs mb-3">Visítanos</p>
          <address class="not-italic space-y-2">
            <a [href]="tienda.mapa" target="_blank" rel="noopener" class="block hover:underline">{{ tienda.direccion }}</a>
            <p>{{ tienda.horario }}</p>
            <p><a [href]="'tel:+' + tienda.whatsapp" class="hover:underline">{{ tienda.telefono }}</a> ·
               <a [href]="whatsapp" target="_blank" rel="noopener" class="hover:underline">WhatsApp</a></p>
          </address>
          <p class="pt-2 text-white/90">Envíos 24/48 h a península · 14 días para cambios</p>
          <div class="pt-2"><app-metodos-pago [claro]="true" /></div>
        </div>
      </div>
      <div class="border-t border-white/15">
        <div class="max-w-7xl mx-auto px-5 py-5 flex flex-col sm:flex-row gap-3 justify-between text-xs text-white/85">
          <p>© {{ anio }} MiMi moda y complementos</p>
          <nav class="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
            <a routerLink="/aviso-legal" class="hover:text-white">Aviso legal</a>
            <a routerLink="/privacidad" class="hover:text-white">Privacidad</a>
            <a routerLink="/cookies" class="hover:text-white">Cookies</a>
          </nav>
        </div>
      </div>
    </footer>
  `
})
export class Footer {
  anio = new Date().getFullYear();
  categorias = CATEGORIAS;
  tienda = TIENDA_FISICA;
  whatsapp = enlaceContacto();
}
