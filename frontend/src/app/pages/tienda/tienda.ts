import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { MARCA } from '../../services/titulo.strategy';
import { enlaceContacto } from '../../services/contacto';
import { Producto, TIPOS_CALZADO, TIPOS_KIDS, TIPOS_ROPA, TiendaService, descuento } from '../../services/tienda.service';

const SUBCATEGORIAS: Record<string, string[]> = { 'Ropa': TIPOS_ROPA, 'Calzado': TIPOS_CALZADO, 'MiMi Kids': TIPOS_KIDS };
import { ProductoCard } from '../../components/producto-card/producto-card';

type Orden = 'recomendados' | 'novedades' | 'precio-asc' | 'precio-desc' | 'descuento';
type RangoPrecio = 'todos' | 'menos25' | '25a40' | 'mas40';

@Component({
  selector: 'app-tienda',
  imports: [RouterLink, ProductoCard],
  template: `
    <section class="pt-10 sm:pt-14">
      <div class="max-w-[1600px] mx-auto px-4 lg:px-10">
        <h1 class="text-4xl sm:text-5xl uppercase">{{ titulo() }}</h1>

        @if (categoria() && tipos().length > 1) {
          <nav class="mt-6 flex flex-wrap gap-2" aria-label="Subcategorías">
            <a routerLink="/tienda" [queryParams]="{ categoria: categoria() }"
               class="px-4 py-1.5 text-xs uppercase tracking-widest border transition"
               [class]="!tipo() ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">Ver todo</a>
            @for (t of tipos(); track t) {
              <a routerLink="/tienda" [queryParams]="{ categoria: categoria(), tipo: t }"
                 class="px-4 py-1.5 text-xs uppercase tracking-widest border transition"
                 [class]="tipo() === t ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ t }}</a>
            }
          </nav>
        }

        <!-- Barra de filtros -->
        <div class="mt-8 mb-6 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div class="flex items-center gap-6">
            <div class="relative filtro">
              <button (click)="abrir('disp')" class="flex items-center gap-1" [attr.aria-expanded]="abierto() === 'disp'">
                Disponibilidad <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">expand_more</span>
              </button>
              @if (abierto() === 'disp') {
                <div class="absolute z-20 mt-2 w-56 bg-white border border-stone shadow-lg p-4 space-y-3">
                  <label class="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" class="text-pine focus:ring-pine" [checked]="soloPocas()" (change)="soloPocas.set(!soloPocas())">
                    Últimas unidades
                  </label>
                </div>
              }
            </div>
            <div class="relative filtro">
              <button (click)="abrir('precio')" class="flex items-center gap-1" [attr.aria-expanded]="abierto() === 'precio'">
                Precio <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">expand_more</span>
              </button>
              @if (abierto() === 'precio') {
                <div class="absolute z-20 mt-2 w-56 bg-white border border-stone shadow-lg p-4 space-y-3">
                  @for (r of rangos; track r.id) {
                    <label class="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="precio" class="text-pine focus:ring-pine" [checked]="rango() === r.id" (change)="rango.set(r.id)">
                      {{ r.texto }}
                    </label>
                  }
                </div>
              }
            </div>
          </div>

          <div class="flex items-center gap-5">
            <span class="text-ink-soft" aria-live="polite">@if (!cargando()) { {{ visibles().length }} {{ visibles().length === 1 ? 'artículo' : 'artículos' }} }</span>
            <label class="flex items-center gap-1">
              <span class="sr-only">Ordenar</span>
              <select [value]="orden()" (change)="orden.set($any($event.target).value)"
                      class="border-0 bg-transparent text-sm pr-8 pl-0 py-0 focus:ring-0 cursor-pointer">
                <option value="recomendados">Ordenar</option>
                <option value="novedades">Novedades</option>
                <option value="precio-asc">Precio: menor a mayor</option>
                <option value="precio-desc">Precio: mayor a menor</option>
                <option value="descuento">Mayor descuento</option>
              </select>
            </label>
            <div class="hidden md:flex items-center gap-1">
              <button (click)="cols.set(2)" aria-label="Vista grande" [attr.aria-pressed]="cols() === 2"
                      class="w-9 h-9 grid place-items-center" [class.bg-stone]="cols() === 2">
                <span class="material-symbols-outlined" style="font-size:20px" aria-hidden="true">grid_view</span>
              </button>
              <button (click)="cols.set(4)" aria-label="Vista compacta" [attr.aria-pressed]="cols() === 4"
                      class="w-9 h-9 grid place-items-center" [class.bg-stone]="cols() === 4">
                <span class="material-symbols-outlined" style="font-size:20px" aria-hidden="true">apps</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Rejilla a todo el ancho -->
      <div class="grid" [class]="claseRejilla()">
        @if (cargando()) {
          @for (i of [1, 2, 3, 4, 5, 6, 7, 8]; track i) {
            <div class="aspect-[3/4] bg-stone animate-pulse border border-white" aria-hidden="true"></div>
          }
        } @else {
          @for (p of visibles(); track p.id) {
            <app-producto-card [producto]="p" />
          }
        }
      </div>

      @if (!cargando() && visibles().length === 0 && !error()) {
        <div class="text-center py-24 px-5 text-ink-soft">
          @if (vacia() && categoria() && !q()) {
            <p class="font-script text-3xl text-pine">Muy pronto</p>
            <p class="mt-2">Estamos preparando esta sección. Mientras tanto, pregúntanos por WhatsApp o pásate por la tienda.</p>
            <div class="mt-6 flex flex-wrap justify-center gap-3">
              <a [href]="contacto" target="_blank" rel="noopener" class="btn btn-dark">Escribir por WhatsApp</a>
              <a routerLink="/tienda" class="btn btn-outline">Ver toda la tienda</a>
            </div>
          } @else {
            <p>No hay artículos con estos filtros.</p>
            <a routerLink="/tienda" class="btn btn-outline mt-6">Ver toda la tienda</a>
          }
        </div>
      }
      @if (error()) {
        <p class="text-center text-ink-soft py-24" role="alert">No se pudo cargar el catálogo. Comprueba tu conexión y recarga la página.</p>
      }
    </section>
  `,
  host: { '(document:click)': 'cerrarFuera($event)' }
})
export class Tienda implements OnInit {
  private tienda = inject(TiendaService);
  private route = inject(ActivatedRoute);
  private title = inject(Title);
  contacto = enlaceContacto('Hola, quería preguntar por artículos de la web');

  todos = signal<Producto[]>([]);
  cargando = signal(true);
  error = signal(false);

  categoria = signal<string | null>(null);
  tipo = signal<string | null>(null);
  novedades = signal(false);
  ofertas = signal(false);
  q = signal('');

  soloPocas = signal(false);
  rango = signal<RangoPrecio>('todos');
  orden = signal<Orden>('recomendados');
  cols = signal<2 | 4>(4);
  abierto = signal<'disp' | 'precio' | null>(null);
  claseRejilla = computed(() => (this.cols() === 4 ? 'grid grid-cols-2 md:grid-cols-4' : 'grid grid-cols-2 lg:grid-cols-2'));

  rangos: { id: RangoPrecio; texto: string }[] = [
    { id: 'todos', texto: 'Todos los precios' },
    { id: 'menos25', texto: 'Menos de 25 €' },
    { id: '25a40', texto: 'De 25 € a 40 €' },
    { id: 'mas40', texto: 'Más de 40 €' },
  ];

  titulo = computed(() => {
    if (this.q()) return 'Resultados: "' + this.q() + '"';
    if (this.ofertas()) return 'Ofertas';
    if (this.novedades()) return 'Novedades para ti';
    if (this.tipo()) return this.categoria() === 'MiMi Kids' ? 'MiMi Kids · ' + this.tipo() : this.tipo()!;
    return this.categoria() ?? 'Toda la tienda';
  });

  /** productos de la sección (categoría, novedades, ofertas o búsqueda) */
  seccion = computed(() => {
    const q = this.normalizar(this.q());
    return this.todos().filter(p =>
      (!this.categoria() || p.categoria === this.categoria()) &&
      (!this.novedades() || p.nuevo) &&
      (!this.ofertas() || !!p.precioAntes) &&
      (!q || this.normalizar(p.nombre + ' ' + p.categoria + ' ' + (p.tipo ?? '') + ' ' + p.descripcion).includes(q)));
  });

  /** Subcategorías: las fijas de cada categoría (aunque aún no tengan productos) más las que aparezcan en el catálogo. */
  tipos = computed(() => {
    const fijas = SUBCATEGORIAS[this.categoria() ?? ''] ?? [];
    const delCatalogo = this.seccion().map(p => p.tipo).filter((t): t is string => !!t && !fijas.includes(t)).sort();
    return [...fijas, ...delCatalogo];
  });

  /** La categoría o subcategoría elegida todavía no tiene ningún producto. */
  vacia = computed(() => this.seccion().filter(p => !this.tipo() || p.tipo === this.tipo()).length === 0);

  visibles = computed(() => {
    const r = this.rango();
    const lista = this.seccion().filter(p =>
      (!this.tipo() || p.tipo === this.tipo()) &&
      (!this.soloPocas() || p.stock <= 3) &&
      (r === 'todos' || (r === 'menos25' && p.precio < 25) || (r === '25a40' && p.precio >= 25 && p.precio <= 40) || (r === 'mas40' && p.precio > 40)));
    switch (this.orden()) {
      case 'novedades': return [...lista].sort((a, b) => Number(b.nuevo) - Number(a.nuevo) || b.id - a.id);
      case 'precio-asc': return [...lista].sort((a, b) => a.precio - b.precio);
      case 'precio-desc': return [...lista].sort((a, b) => b.precio - a.precio);
      case 'descuento': return [...lista].sort((a, b) => descuento(b) - descuento(a));
      default: return lista;
    }
  });

  ngOnInit() {
    this.tienda.productos().subscribe({
      next: p => { this.todos.set(p); this.cargando.set(false); },
      error: () => { this.error.set(true); this.cargando.set(false); },
    });
    this.route.queryParamMap.subscribe(q => {
      this.categoria.set(q.get('categoria'));
      this.tipo.set(q.get('tipo'));
      this.novedades.set(!!q.get('novedades'));
      this.ofertas.set(!!q.get('ofertas'));
      this.q.set(q.get('q') ?? '');
      this.soloPocas.set(false);
      this.rango.set('todos');
      this.abierto.set(null);
      this.title.setTitle(`${this.titulo()} · ${MARCA}`);
    });
  }

  abrir(cual: 'disp' | 'precio') {
    this.abierto.update(a => (a === cual ? null : cual));
  }

  cerrarFuera(e: Event) {
    const el = e.target as HTMLElement;
    if (!el.closest('.filtro')) this.abierto.set(null);
  }

  private normalizar(t: string) {
    return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }
}
