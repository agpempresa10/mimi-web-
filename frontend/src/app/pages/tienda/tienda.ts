import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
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
          <button type="button" (click)="panel.set(true)" class="inline-flex items-center gap-2 rounded-full border border-ink/30 hover:border-ink hover:bg-stone px-5 py-2 text-xs uppercase tracking-[0.2em] transition" aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>
            Filtrar
            @if (nActivos() > 0) { <span class="ml-0.5 min-w-5 h-5 px-1 rounded-full bg-pine text-white text-[10px] grid place-items-center">{{ nActivos() }}</span> }
          </button>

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

        @if (chips().length) {
          <div class="-mt-2 mb-6 flex flex-wrap items-center gap-2" aria-label="Filtros activos">
            @for (c of chips(); track c.texto) {
              <button type="button" (click)="c.quitar()" [attr.aria-label]="'Quitar filtro ' + c.texto"
                      class="inline-flex items-center gap-2 rounded-full bg-stone hover:bg-blush transition pl-4 pr-3 py-1.5 text-xs tracking-wide">
                {{ c.texto }}
                <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
              </button>
            }
            <button type="button" (click)="limpiar()" class="px-2 py-1.5 text-xs uppercase tracking-[0.2em] underline underline-offset-4 text-ink-soft hover:text-ink">Borrar todo</button>
          </div>
        }
      </div>

      <!-- Ventana de filtros -->
      @if (panel()) {
        <div class="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Filtros">
          <div class="absolute inset-0 bg-ink/50" (click)="panel.set(false)"></div>
          <aside class="absolute right-0 top-0 h-full w-full sm:w-[420px] bg-paper shadow-2xl flex flex-col">
            <div class="flex items-center justify-between px-6 h-16 border-b border-stone shrink-0">
              <h2 class="text-2xl uppercase">Filtrar</h2>
              <button type="button" (click)="panel.set(false)" aria-label="Cerrar filtros" class="w-10 h-10 grid place-items-center hover:bg-stone rounded-full">
                <span class="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>

            <div class="flex-1 overflow-y-auto px-6 py-6 space-y-8">
              <section>
                <h3 class="text-[11px] uppercase tracking-[0.25em] text-ink-soft mb-3">Precio</h3>
                <div class="flex flex-wrap gap-2">
                  @for (r of rangos; track r.id) {
                    <button type="button" (click)="rango.set(r.id)" [attr.aria-pressed]="rango() === r.id"
                            class="px-4 py-2 text-sm border transition"
                            [class]="rango() === r.id ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ r.texto }}</button>
                  }
                </div>
              </section>

              @if (!categoria()) {
                <section>
                  <h3 class="text-[11px] uppercase tracking-[0.25em] text-ink-soft mb-3">Categoría</h3>
                  <div class="space-y-3">
                    @for (c of categoriasUI; track c) {
                      <div>
                        <button type="button" (click)="alternarCat(c)" [attr.aria-pressed]="catsSel().includes(c)"
                                class="px-4 py-2 text-sm border transition"
                                [class]="catsSel().includes(c) ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ c }}</button>
                        @if (catsSel().includes(c) && subsDe(c).length) {
                          <div class="mt-2 ml-3 pl-4 border-l-2 border-blush">
                            <p class="text-[10px] uppercase tracking-[0.2em] text-ink-soft mb-2">{{ c }}</p>
                            <div class="flex flex-wrap gap-2">
                              @for (t of subsDe(c); track t) {
                                <button type="button" (click)="alternar(tiposSel, c + '|' + t)" [attr.aria-pressed]="tiposSel().includes(c + '|' + t)"
                                        class="px-3 py-1.5 text-sm border transition"
                                        [class]="tiposSel().includes(c + '|' + t) ? 'bg-wine text-white border-wine' : 'border-ink/25 hover:border-ink'">{{ t }}</button>
                              }
                            </div>
                          </div>
                        }
                      </div>
                    }
                  </div>
                </section>
              } @else if (!tipo() && tiposDisponibles().length > 1) {
                <section>
                  <h3 class="text-[11px] uppercase tracking-[0.25em] text-ink-soft mb-3">Tipo</h3>
                  <div class="flex flex-wrap gap-2">
                    @for (t of tiposDisponibles(); track t) {
                      <button type="button" (click)="alternar(tiposSel, categoria() + '|' + t)" [attr.aria-pressed]="tiposSel().includes(categoria() + '|' + t)"
                              class="px-4 py-2 text-sm border transition"
                              [class]="tiposSel().includes(categoria() + '|' + t) ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ t }}</button>
                    }
                  </div>
                </section>
              }

              @if (tallasDisponibles().length) {
                <section>
                  <h3 class="text-[11px] uppercase tracking-[0.25em] text-ink-soft mb-3">Talla</h3>
                  <div class="flex flex-wrap gap-2">
                    @for (t of tallasDisponibles(); track t) {
                      <button type="button" (click)="alternar(tallasSel, t)" [attr.aria-pressed]="tallasSel().includes(t)"
                              class="min-w-12 h-11 px-3 text-sm border transition"
                              [class]="tallasSel().includes(t) ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ t }}</button>
                    }
                  </div>
                </section>
              }

              @if (coloresDisponibles().length) {
                <section>
                  <h3 class="text-[11px] uppercase tracking-[0.25em] text-ink-soft mb-3">Color</h3>
                  <div class="flex flex-wrap gap-3">
                    @for (c of coloresDisponibles(); track c.nombre) {
                      <button type="button" (click)="alternar(coloresSel, c.nombre)" [attr.aria-pressed]="coloresSel().includes(c.nombre)" [attr.aria-label]="c.nombre" [title]="c.nombre"
                              class="flex flex-col items-center gap-1 w-14">
                        <span class="w-9 h-9 rounded-full border border-ink/20 transition"
                              [class]="coloresSel().includes(c.nombre) ? 'ring-2 ring-offset-2 ring-ink' : ''" [style.background]="c.hex"></span>
                        <span class="text-[10px] text-ink-soft leading-tight text-center">{{ c.nombre }}</span>
                      </button>
                    }
                  </div>
                </section>
              }

              <section>
                <h3 class="text-[11px] uppercase tracking-[0.25em] text-ink-soft mb-3">Más</h3>
                <div class="space-y-3 text-sm">
                  <label class="flex items-center gap-3 cursor-pointer"><input type="checkbox" class="text-pine focus:ring-pine" [checked]="soloOfertas()" (change)="soloOfertas.set(!soloOfertas())"> En oferta</label>
                  <label class="flex items-center gap-3 cursor-pointer"><input type="checkbox" class="text-pine focus:ring-pine" [checked]="soloNuevos()" (change)="soloNuevos.set(!soloNuevos())"> Novedades</label>
                  <label class="flex items-center gap-3 cursor-pointer"><input type="checkbox" class="text-pine focus:ring-pine" [checked]="soloPocas()" (change)="soloPocas.set(!soloPocas())"> Últimas unidades</label>
                </div>
              </section>
            </div>

            <div class="shrink-0 border-t border-stone p-4 flex gap-3">
              <button type="button" (click)="limpiar()" [disabled]="nActivos() === 0"
                      class="px-5 py-3 text-xs uppercase tracking-[0.2em] border border-ink/30 hover:border-ink disabled:opacity-40 disabled:hover:border-ink/30">Borrar todo</button>
              <button type="button" (click)="panel.set(false)"
                      class="flex-1 rounded-full bg-ink text-white hover:bg-wine transition px-5 py-3 text-xs uppercase tracking-[0.2em]">
                Ver {{ visibles().length }} {{ visibles().length === 1 ? 'artículo' : 'artículos' }}
              </button>
            </div>
          </aside>
        </div>
      }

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
  host: { '(document:keydown.escape)': 'panel.set(false)' }
})
export class Tienda implements OnInit {
  private tienda = inject(TiendaService);
  private route = inject(ActivatedRoute);
  private title = inject(Title);
  constructor() {
    effect(() => { if (typeof document !== 'undefined') document.body.style.overflow = this.panel() ? 'hidden' : ''; });
  }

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
  panel = signal(false);
  tiposSel = signal<string[]>([]);   // 'Categoría|Tipo'
  catsSel = signal<string[]>([]);
  categoriasUI = ['Ropa', 'Calzado', 'Bolsos', 'Complementos', 'MiMi Kids'];
  tallasSel = signal<string[]>([]);
  coloresSel = signal<string[]>([]);
  soloOfertas = signal(false);
  soloNuevos = signal(false);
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

  /** Tipos de prenda que tienen productos en la sección actual. */
  tiposDisponibles = computed(() => [...new Set(this.seccion().map(p => p.tipo).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b)));

  /** ¿Cumple el producto lo elegido en Categoría / subcategoría? */
  private coincideCat(p: Producto) {
    const cats = this.catsSel(), subs = this.tiposSel();
    if (!cats.length && !subs.length) return true;
    const clave = p.categoria + '|' + (p.tipo ?? '');
    if (subs.includes(clave)) return true;
    return cats.includes(p.categoria) && !subs.some(k => k.startsWith(p.categoria + '|'));
  }

  /** Productos de la sección tras elegir categorías y subcategorías (de aquí salen tallas y colores). */
  base = computed(() => this.seccion().filter(p => (!this.tipo() || p.tipo === this.tipo()) && this.coincideCat(p)));

  /** Subcategorías con productos de una categoría. */
  subsDe(c: string) {
    return [...new Set(this.todos().filter(p => p.categoria === c).map(p => p.tipo).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b));
  }

  alternarCat(c: string) {
    const on = this.catsSel().includes(c);
    this.catsSel.update(v => (on ? v.filter(x => x !== c) : [...v, c]));
    if (on) this.tiposSel.update(v => v.filter(k => !k.startsWith(c + '|')));
  }

  /** Filtros activos, para mostrarlos debajo del botón con una X. */
  chips = computed(() => {
    const l: { texto: string; quitar: () => void }[] = [];
    const quitar = (sig: { update(f: (v: string[]) => string[]): void }, x: string) => () => sig.update(v => v.filter(y => y !== x));
    for (const c of this.catsSel()) l.push({ texto: c, quitar: () => this.alternarCat(c) });
    for (const k of this.tiposSel()) {
      const [c, t] = k.split('|');
      l.push({ texto: this.catsSel().includes(c) ? c + ' · ' + t : t, quitar: quitar(this.tiposSel, k) });
    }
    const r = this.rangos.find(x => x.id === this.rango());
    if (r && this.rango() !== 'todos') l.push({ texto: r.texto, quitar: () => this.rango.set('todos') });
    for (const t of this.tallasSel()) l.push({ texto: 'Talla ' + t, quitar: quitar(this.tallasSel, t) });
    for (const c of this.coloresSel()) l.push({ texto: c, quitar: quitar(this.coloresSel, c) });
    if (this.soloOfertas()) l.push({ texto: 'En oferta', quitar: () => this.soloOfertas.set(false) });
    if (this.soloNuevos()) l.push({ texto: 'Novedades', quitar: () => this.soloNuevos.set(false) });
    if (this.soloPocas()) l.push({ texto: 'Últimas unidades', quitar: () => this.soloPocas.set(false) });
    return l;
  });

  /** Tallas que existen en la sección actual, ordenadas (XS…XXL, luego numéricas). */
  tallasDisponibles = computed(() => {
    const orden = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'ÚNICA', 'UNICA'];
    const set = new Set(this.base().flatMap(p => p.tallas));
    const clave = (t: string) => { const i = orden.indexOf(t.toUpperCase()); return i >= 0 ? i : 100 + (parseFloat(t) || 0); };
    return [...set].sort((a, b) => clave(a) - clave(b) || a.localeCompare(b));
  });

  coloresDisponibles = computed(() => {
    const m = new Map<string, string>();
    for (const p of this.base()) for (const c of p.colores) if (!m.has(c.nombre)) m.set(c.nombre, c.hex);
    return [...m].map(([nombre, hex]) => ({ nombre, hex })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  });

  /** Nº de filtros activos (para la burbuja del botón). */
  nActivos = computed(() => (this.rango() !== 'todos' ? 1 : 0) + this.catsSel().length + this.tiposSel().length + this.tallasSel().length + this.coloresSel().length
    + Number(this.soloOfertas()) + Number(this.soloNuevos()) + Number(this.soloPocas()));

  visibles = computed(() => {
    const r = this.rango();
    const lista = this.base().filter(p =>
      (!this.soloPocas() || p.stock <= 3) &&
      (!this.soloOfertas() || !!p.precioAntes) &&
      (!this.soloNuevos() || p.nuevo) &&
      (!this.tallasSel().length || p.tallas.some(t => this.tallasSel().includes(t))) &&
      (!this.coloresSel().length || p.colores.some(c => this.coloresSel().includes(c.nombre))) &&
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
      this.limpiar();
      this.panel.set(false);
      this.title.setTitle(`${this.titulo()} · ${MARCA}`);
    });
  }

  alternar(sig: { (): string[]; update(f: (v: string[]) => string[]): void }, valor: string) {
    sig.update(v => (v.includes(valor) ? v.filter(x => x !== valor) : [...v, valor]));
  }

  limpiar() {
    this.soloPocas.set(false);
    this.soloOfertas.set(false);
    this.soloNuevos.set(false);
    this.rango.set('todos');
    this.tiposSel.set([]);
    this.catsSel.set([]);
    this.tallasSel.set([]);
    this.coloresSel.set([]);
  }

  private normalizar(t: string) {
    return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }
}
