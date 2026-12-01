import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Producto, TiendaService } from '../../services/tienda.service';
import { ProductoCard } from '../../components/producto-card/producto-card';
import { MARCA } from '../../services/titulo.strategy';

type Orden = 'relevancia' | 'novedades' | 'precio-asc' | 'precio-desc';

/** Quita tildes y pasa a minúsculas para buscar sin importar cómo se escriba. */
const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

@Component({
  selector: 'app-tienda',
  imports: [RouterLink, ProductoCard],
  template: `
    <section class="max-w-7xl mx-auto px-5 pt-12">
      <h1 class="text-4xl sm:text-5xl text-center">{{ titulo() }}</h1>

      <nav class="mt-8 flex flex-wrap justify-center gap-2" aria-label="Categorías">
        <a routerLink="/tienda" class="px-4 py-2 rounded-full text-xs uppercase tracking-widest border transition"
           [class]="!categoria() && !novedades() ? 'bg-pine text-white border-pine' : 'border-ink/30 hover:border-ink'">Todo</a>
        <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="px-4 py-2 rounded-full text-xs uppercase tracking-widest border transition"
           [class]="novedades() ? 'bg-pine text-white border-pine' : 'border-ink/30 hover:border-ink'">Novedades</a>
        @for (c of categorias; track c) {
          <a routerLink="/tienda" [queryParams]="{ categoria: c }" class="px-4 py-2 rounded-full text-xs uppercase tracking-widest border transition"
             [class]="categoria() === c ? 'bg-pine text-white border-pine' : 'border-ink/30 hover:border-ink'">{{ c }}</a>
        }
      </nav>

      @if (tipos().length > 1) {
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          <button (click)="tipo.set(null)" class="px-3 py-1.5 rounded-full text-xs border transition" [attr.aria-pressed]="!tipo()"
                  [class]="!tipo() ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">Todo {{ categoria()?.toLowerCase() }}</button>
          @for (t of tipos(); track t) {
            <button (click)="tipo.set(t)" class="px-3 py-1.5 rounded-full text-xs border transition" [attr.aria-pressed]="tipo() === t"
                    [class]="tipo() === t ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ t }}</button>
          }
        </div>
      }

      <div class="mt-10 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <p class="text-sm text-ink-soft" aria-live="polite">
          @if (!cargando()) { {{ visibles().length }} {{ visibles().length === 1 ? 'producto' : 'productos' }} }
        </p>
        <div class="flex gap-3">
          <label class="relative flex-1 sm:w-64">
            <span class="sr-only">Buscar en la tienda</span>
            <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" style="font-size:18px" aria-hidden="true">search</span>
            <input type="search" placeholder="Buscar…" [value]="busqueda()" (input)="busqueda.set($any($event.target).value)"
                   class="w-full pl-9 pr-3 py-2 text-sm rounded-full border-ink/25 bg-white/70 focus:border-pine focus:ring-pine/30">
          </label>
          <label>
            <span class="sr-only">Ordenar</span>
            <select [value]="orden()" (change)="orden.set($any($event.target).value)"
                    class="py-2 pl-3 pr-8 text-sm rounded-full border-ink/25 bg-white/70 focus:border-pine focus:ring-pine/30">
              <option value="relevancia">Destacados</option>
              <option value="novedades">Novedades primero</option>
              <option value="precio-asc">Precio: de menor a mayor</option>
              <option value="precio-desc">Precio: de mayor a menor</option>
            </select>
          </label>
        </div>
      </div>

      <div class="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10">
        @if (cargando()) {
          @for (i of [1, 2, 3, 4, 5, 6, 7, 8]; track i) {
            <div aria-hidden="true">
              <div class="aspect-[3/4] rounded-2xl bg-stone animate-pulse"></div>
              <div class="mt-3 h-4 w-2/3 rounded bg-stone animate-pulse"></div>
            </div>
          }
        } @else {
          @for (p of visibles(); track p.id) {
            <app-producto-card [producto]="p" />
          }
        }
      </div>

      @if (!cargando() && !error() && visibles().length === 0) {
        <div class="text-center py-16">
          <p class="text-ink-soft">No hemos encontrado nada{{ busqueda() ? ' con «' + busqueda() + '»' : '' }}.</p>
          <button class="btn btn-outline mt-6" (click)="limpiar()">Ver toda la tienda</button>
        </div>
      }
      @if (error()) {
        <div class="text-center py-12" role="alert">
          <p class="text-ink-soft">No se pudo cargar el catálogo. Comprueba tu conexión.</p>
          <button class="btn btn-outline mt-6" (click)="cargar()">Reintentar</button>
        </div>
      }
    </section>
  `
})
export class Tienda implements OnInit {
  private tienda = inject(TiendaService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private title = inject(Title);

  categorias = ['Ropa', 'Conjuntos', 'Abrigos y chaquetas', 'Calzado', 'Bolsos', 'MiMi Kids'];
  categoria = signal<string | null>(null);
  novedades = signal(false);
  productos = signal<Producto[]>([]);
  cargando = signal(true);
  error = signal(false);
  tipo = signal<string | null>(null);
  busqueda = signal('');
  orden = signal<Orden>('relevancia');

  titulo = computed(() => this.categoria() ?? (this.novedades() ? 'Novedades' : 'Toda la tienda'));

  // Tipos dentro de la categoría (p. ej. en Calzado: Botas, Bailarinas, Sandalias)
  tipos = computed(() => this.categoria()
    ? [...new Set(this.productos().map(p => p.tipo).filter((t): t is string => !!t))]
    : []);

  visibles = computed(() => {
    const q = normalizar(this.busqueda().trim());
    const lista = this.productos()
      .filter(p => !this.novedades() || p.nuevo)
      .filter(p => !this.tipo() || p.tipo === this.tipo())
      .filter(p => !q || normalizar(`${p.nombre} ${p.categoria} ${p.tipo ?? ''} ${p.colores.map(c => c.nombre).join(' ')}`).includes(q));
    switch (this.orden()) {
      case 'precio-asc': return [...lista].sort((a, b) => a.precio - b.precio);
      case 'precio-desc': return [...lista].sort((a, b) => b.precio - a.precio);
      case 'novedades': return [...lista].sort((a, b) => Number(b.nuevo) - Number(a.nuevo));
      default: return lista;
    }
  });

  ngOnInit() {
    this.route.queryParamMap.subscribe(q => {
      this.categoria.set(q.get('categoria'));
      this.novedades.set(q.has('novedades'));
      this.tipo.set(q.get('tipo'));
      this.title.setTitle(`${this.titulo()} · ${MARCA}`);
      this.cargar();
    });
  }

  cargar() {
    this.error.set(false);
    this.cargando.set(true);
    this.tienda.productos(this.categoria() ?? undefined).subscribe({
      next: p => { this.productos.set(p); this.cargando.set(false); },
      error: () => { this.error.set(true); this.cargando.set(false); },
    });
  }

  limpiar() {
    this.busqueda.set('');
    this.tipo.set(null);
    this.router.navigate(['/tienda']);
  }
}
