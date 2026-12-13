import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Footer } from './components/footer/footer';
import { enlaceContacto, hayWhatsapp } from './services/contacto';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  template: `
    <a href="#contenido" class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:rounded-full focus:shadow">
      Saltar al contenido
    </a>
    <app-header />
    <main id="contenido" class="min-h-[70vh]" tabindex="-1"><router-outlet /></main>
    <app-footer />

    <!-- Botón flotante de contacto -->
    <a [href]="enlace" target="_blank" rel="noopener" [attr.aria-label]="whatsapp ? 'Escríbenos por WhatsApp' : 'Escríbenos por Instagram'"
       class="fixed z-50 right-5 bottom-5 w-14 h-14 rounded-full bg-pine text-white shadow-xl grid place-items-center hover:bg-pine-dark hover:scale-105 transition">
      @if (whatsapp) {
        <svg viewBox="0 0 24 24" class="w-7 h-7" fill="currentColor" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/>
        </svg>
      } @else {
        <span class="material-symbols-outlined" style="font-size:28px" aria-hidden="true">chat</span>
      }
    </a>
  `
})
export class App {
  enlace = enlaceContacto();
  whatsapp = hayWhatsapp;
}
