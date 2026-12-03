import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Producto, TiendaService } from '../../services/tienda.service';
import { FavoritosService } from '../../services/favoritos.service';
import { ProductoCard } from '../../components/producto-card/producto-card';

@Component({
  selector: 'app-favoritos',
  imports: [RouterLink, ProductoCard],
  template: `
    <section class="pt-10 sm:pt-14">
      <div class="max-w-[1600px] mx-auto px-4 lg:px-10 mb-8">
        <h1 class="text-4xl sm:text-5xl uppercase">Mis favoritos</h1>
        <p class="mt-3 text-sm text-ink-soft">{{ lista().length }} artículos</p>
      </div>
      @if (lista().length) {
        <div class="grid grid-cols-2 md:grid-cols-4">
          @for (p of lista(); track p.id) { <app-producto-card [producto]="p" /> }
        </div>
      } @else {
        <div class="text-center py-20 text-ink-soft">
          <span class="material-symbols-outlined" style="font-size:56px">favorite</span>
          <p class="mt-3">Aún no tienes favoritos. Pulsa el corazón de cualquier prenda para guardarla aquí.</p>
          <a routerLink="/tienda" class="btn btn-dark mt-6">Ir a la tienda</a>
        </div>
      }
    </section>
  `
})
export class Favoritos implements OnInit {
  private tienda = inject(TiendaService);
  private favs = inject(FavoritosService);
  private todos = signal<Producto[]>([]);
  lista = computed(() => this.todos().filter(p => this.favs.es(p.id)));

  ngOnInit() {
    this.tienda.productos().subscribe({ next: p => this.todos.set(p), error: () => {} });
  }
}
