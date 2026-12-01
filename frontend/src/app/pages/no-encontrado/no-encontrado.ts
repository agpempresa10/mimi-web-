import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  template: `
    <section class="max-w-xl mx-auto px-5 py-24 text-center">
      <p class="font-script text-3xl text-pine">Vaya…</p>
      <h1 class="text-5xl sm:text-6xl mt-2">Página no encontrada</h1>
      <p class="mt-5 text-ink-soft">Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <div class="mt-10 flex flex-wrap justify-center gap-4">
        <a routerLink="/" class="btn btn-dark">Ir al inicio</a>
        <a routerLink="/tienda" class="btn btn-outline">Ver la tienda</a>
      </div>
    </section>
  `
})
export class NoEncontrado {}
