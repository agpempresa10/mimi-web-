import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { mensajeError } from '../../services/auth.service';
import { CatalogoAdminService, PrendaAdmin, PrendaForm } from '../../services/catalogo-admin.service';
import { CATEGORIAS, Subfiltro, TiendaService } from '../../services/tienda.service';
import { comprimirFoto } from '../../services/opiniones.service';

interface TallaForm { talla: string; unidades: number; }
interface ColorForm { nombre: string; hex: string; tallas: TallaForm[]; paleta?: boolean; }
interface FotoNueva { archivo: File; vista: string; }

/** Colores habituales de moda. Escribe el nombre en el buscador o pulsa uno de la paleta. */
const PALETA: { nombre: string; hex: string }[] = [
  { nombre: 'Negro', hex: '#222222' }, { nombre: 'Blanco', hex: '#ffffff' }, { nombre: 'Crudo', hex: '#f3ece0' },
  { nombre: 'Beige', hex: '#d9c7ad' }, { nombre: 'Camel', hex: '#c19a6b' }, { nombre: 'Marrón', hex: '#8b5e3c' },
  { nombre: 'Marrón chocolate', hex: '#5b3a2a' }, { nombre: 'Gris', hex: '#9a9a9a' }, { nombre: 'Gris perla', hex: '#d0d0d0' },
  { nombre: 'Antracita', hex: '#3a3d40' }, { nombre: 'Azul marino', hex: '#1f2d4d' }, { nombre: 'Azul', hex: '#4a6fa5' },
  { nombre: 'Azul claro', hex: '#9cc0e7' }, { nombre: 'Azul vaquero', hex: '#4a5a7a' }, { nombre: 'Turquesa', hex: '#3fb8af' },
  { nombre: 'Verde', hex: '#4f7a4a' }, { nombre: 'Verde salvia', hex: '#9aa58a' }, { nombre: 'Verde botella', hex: '#1f4d3a' },
  { nombre: 'Kaki', hex: '#8b8a6e' }, { nombre: 'Menta', hex: '#a8dcc5' }, { nombre: 'Amarillo', hex: '#f2d04b' },
  { nombre: 'Mostaza', hex: '#d9a21b' }, { nombre: 'Naranja', hex: '#e8832a' }, { nombre: 'Coral', hex: '#ff6f61' },
  { nombre: 'Salmón', hex: '#f4a28c' }, { nombre: 'Terracota', hex: '#c8643c' }, { nombre: 'Rojo', hex: '#d12a2a' },
  { nombre: 'Granate', hex: '#7c2e3f' }, { nombre: 'Burdeos', hex: '#6d1a2c' }, { nombre: 'Rosa', hex: '#f0a6bd' },
  { nombre: 'Rosa palo', hex: '#e8c4c4' }, { nombre: 'Fucsia', hex: '#d6336c' }, { nombre: 'Malva', hex: '#b79ac7' },
  { nombre: 'Lila', hex: '#c9b3e6' }, { nombre: 'Morado', hex: '#6b3fa0' }, { nombre: 'Plata', hex: '#c0c0c0' },
  { nombre: 'Dorado', hex: '#c9a24b' },
];

const PRESETS = [
  { nombre: 'XS a XL', tallas: ['XS', 'S', 'M', 'L', 'XL'] },
  { nombre: 'Talla única', tallas: ['Única'] },
  { nombre: 'Calzado 36-41', tallas: ['36', '37', '38', '39', '40', '41'] },
  { nombre: 'Niños 4-14', tallas: ['4', '5', '6', '8', '10', '12', '14'] },
];

/** Panel de prendas: lista, añadir, editar (datos, colores, tallas, unidades y fotos) y eliminar. */
@Component({
  selector: 'app-prendas-admin',
  imports: [FormsModule, CurrencyPipe],
  template: `
    @if (mensaje()) { <p class="mb-4 text-sm bg-blush/60 rounded-lg px-4 py-3" role="status">{{ mensaje() }}</p> }
    @if (error()) { <p class="mb-4 text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }

    <!-- LISTA -->
    @if (!editando()) {
      <div class="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="Tienda">
        @for (t of tiendas; track t.id) {
          <button type="button" role="tab" [attr.aria-selected]="tienda_() === t.id" (click)="tienda_.set(t.id)"
                  class="px-5 h-10 rounded-full border text-xs uppercase tracking-[0.2em] transition-colors"
                  [class]="tienda_() === t.id ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ t.texto }}</button>
        }
      </div>
      <div class="flex flex-wrap items-center gap-3 mb-5">
        <button type="button" (click)="nueva()" class="btn btn-dark px-6 h-11 uppercase tracking-[0.2em] text-xs">+ Añadir prenda</button>
        <input type="search" [ngModel]="q()" (ngModelChange)="q.set($event)" placeholder="Buscar prenda" aria-label="Buscar prenda"
               class="bg-white border-ink/25 rounded-lg h-11 px-4 w-full sm:w-72 focus:border-pine focus:ring-pine">
        <span class="text-sm text-ink-soft">{{ filtradas().length }} prendas</span>
        <button type="button" (click)="mostrarSubfiltros.set(!mostrarSubfiltros())" class="px-5 h-11 border border-ink/25 rounded-full uppercase tracking-[0.2em] text-xs hover:border-ink">
          {{ mostrarSubfiltros() ? 'Cerrar subfiltros' : 'Subfiltros' }}
        </button>
      </div>

      @if (mostrarSubfiltros()) {
        <div class="mb-6 border border-stone bg-white/70 rounded-xl p-5">
          <p class="text-sm text-ink-soft">Son los filtros que ve la clienta dentro de cada categoría (Pantalones, Botas…). Añade o quita los que quieras. No se puede quitar uno que tenga prendas.</p>
          <div class="mt-4 grid gap-5 sm:grid-cols-2">
            @for (g of conSubfiltros(); track g.categoria) {
              <div>
                <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">{{ g.categoria }}</p>
                <div class="mt-2 flex flex-wrap gap-2">
                  @for (s of g.lista; track s.id) {
                    <span class="inline-flex items-center gap-1 pl-3 pr-1 h-8 border border-ink/20 rounded-full text-sm bg-white">
                      {{ s.nombre }}
                      <button type="button" (click)="quitarSubfiltro(s)" [attr.aria-label]="'Quitar ' + s.nombre" class="w-6 h-6 text-ink-soft hover:text-red-700">×</button>
                    </span>
                  } @empty { <span class="text-xs text-ink-soft">Sin subfiltros</span> }
                </div>
                <div class="mt-2 flex gap-2">
                  <input [ngModel]="nuevoSubfiltro[g.categoria]" (ngModelChange)="nuevoSubfiltro[g.categoria] = $event" (keyup.enter)="anadirSubfiltro(g.categoria)"
                         maxlength="60" placeholder="Nuevo subfiltro" [attr.aria-label]="'Nuevo subfiltro de ' + g.categoria"
                         class="flex-1 min-w-0 bg-white border-ink/25 rounded-lg h-9 px-3 text-sm focus:border-pine focus:ring-pine">
                  <button type="button" (click)="anadirSubfiltro(g.categoria)" class="px-4 h-9 border border-ink/25 rounded-full text-xs uppercase tracking-[0.15em] hover:border-ink">Añadir</button>
                </div>
              </div>
            }
          </div>
        </div>
      }
      @if (cargando()) { <p class="text-ink-soft" role="status">Cargando…</p> }
      <div class="space-y-3">
        @for (p of filtradas(); track p.id) {
          <article class="flex items-center gap-4 border border-stone bg-white/70 rounded-xl p-3">
            <div class="w-16 h-20 shrink-0 bg-stone rounded-lg overflow-hidden">
              @if (miniatura(p); as m) { <img [src]="m" alt="" class="w-full h-full object-cover"> }
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium truncate">{{ p.nombre }}</p>
              <p class="text-xs text-ink-soft">@if (p.categoria === 'MiMi Kids') { <span class="px-2 py-0.5 rounded-full bg-blush text-wine uppercase tracking-[0.1em] mr-1">MiMi Kids</span> } @else { <span class="px-2 py-0.5 rounded-full bg-stone uppercase tracking-[0.1em] mr-1">MiMi</span> }{{ p.categoria }}@if (p.tipo) { · {{ p.tipo }} }</p>
              <p class="text-sm mt-1">
                {{ p.precioFinal | currency: 'EUR' : 'symbol' : '1.2-2' }}
                @if (p.descuento) { <span class="text-xs text-clay ml-1">-{{ p.descuento }} %</span> }
                <span class="text-xs text-ink-soft ml-2">· {{ unidades(p) }} uds.</span>
              </p>
              <p class="mt-1 flex flex-wrap gap-1.5 text-[10px] uppercase tracking-[0.12em]">
                @if (p.nuevo) { <span class="px-2 py-0.5 rounded-full bg-pine/15 text-pine">Novedad</span> }
                @if (!p.activo) { <span class="px-2 py-0.5 rounded-full bg-ink/10">Oculta</span> }
                @if (unidades(p) === 0) { <span class="px-2 py-0.5 rounded-full bg-blush text-wine">Agotada</span> }
              </p>
            </div>
            <button type="button" (click)="editar(p)" class="shrink-0 px-5 h-10 border border-ink/25 rounded-full uppercase tracking-[0.2em] text-xs hover:border-ink">Editar</button>
          </article>
        } @empty {
          @if (!cargando()) { <p class="text-ink-soft">No hay prendas.</p> }
        }
      </div>
    }

    <!-- FORMULARIO -->
    @if (editando()) {
      <div class="max-w-3xl">
        <h2 class="text-2xl uppercase">{{ idEdicion() ? 'Editar prenda' : 'Añadir prenda' }}</h2>

        <div class="mt-6 grid gap-5">
          <label class="block">
            <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Título</span>
            <input [(ngModel)]="f.nombre" maxlength="160" class="mt-1 w-full bg-white border-ink/25 rounded-lg h-11 px-4 focus:border-pine focus:ring-pine">
          </label>

          <div class="grid sm:grid-cols-2 gap-5">
            <label class="block">
              <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Categoría</span>
              <select [(ngModel)]="f.categoria" class="mt-1 w-full bg-white border-ink/25 rounded-lg h-11 focus:border-pine focus:ring-pine">
                @for (c of categorias; track c) { <option [value]="c">{{ c }}</option> }
              </select>
            </label>
            <label class="block">
              <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Tipo (subfiltro)</span>
              <input [(ngModel)]="f.tipo" list="tipos-prenda" maxlength="60" placeholder="Pantalones, Conjuntos…"
                     class="mt-1 w-full bg-white border-ink/25 rounded-lg h-11 px-4 focus:border-pine focus:ring-pine">
              <datalist id="tipos-prenda">@for (t of tipos(); track t) { <option [value]="t"></option> }</datalist>
            </label>
          </div>

          <div class="grid sm:grid-cols-2 gap-5 items-end">
            <label class="block">
              <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Precio normal (€)</span>
              <input type="number" min="0" step="0.01" [(ngModel)]="f.precio" class="mt-1 w-full bg-white border-ink/25 rounded-lg h-11 px-4 focus:border-pine focus:ring-pine">
            </label>
            <div>
              <label class="flex items-center gap-2 h-11">
                <input type="checkbox" [(ngModel)]="enDescuento" class="rounded border-ink/40 text-pine focus:ring-pine">
                <span class="text-sm">En descuento</span>
                @if (enDescuento) {
                  <input type="number" min="1" max="90" step="1" [(ngModel)]="f.descuento" aria-label="Porcentaje de descuento"
                         class="w-20 bg-white border-ink/25 rounded-lg h-10 px-3 focus:border-pine focus:ring-pine">
                  <span class="text-sm">%</span>
                }
              </label>
              @if (enDescuento && f.precio > 0) {
                <p class="text-xs text-ink-soft">Precio final: {{ precioFinal() | currency: 'EUR' : 'symbol' : '1.2-2' }}</p>
              }
            </div>
          </div>

          <label class="block">
            <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Descripción</span>
            <textarea [(ngModel)]="f.descripcion" rows="4" maxlength="2000" class="mt-1 w-full bg-white border-ink/25 rounded-lg px-4 py-3 focus:border-pine focus:ring-pine"></textarea>
          </label>

          <div class="flex flex-wrap gap-x-8 gap-y-3">
            <label class="flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="f.nuevo" class="rounded border-ink/40 text-pine focus:ring-pine"> Novedad</label>
            <label class="flex items-center gap-2 text-sm"><input type="checkbox" [(ngModel)]="f.activo" class="rounded border-ink/40 text-pine focus:ring-pine"> Visible en la tienda</label>
          </div>

          <!-- COLORES, TALLAS Y UNIDADES -->
          <div>
            <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Colores, tallas y unidades</p>
            <div class="mt-3 space-y-4">
              @for (c of colores; track $index; let i = $index) {
                <div class="border border-stone bg-white/70 rounded-xl p-4">
                  <div class="flex flex-wrap items-center gap-3">
                    <input type="color" [(ngModel)]="c.hex" aria-label="Tono del color" class="w-10 h-10 rounded-full border border-ink/20 p-0 cursor-pointer">
                    <input [ngModel]="c.nombre" (ngModelChange)="c.nombre = $event; autoColor(c)" maxlength="60" placeholder="Busca o escribe el color (coral, burdeos…)" aria-label="Nombre del color"
                           class="flex-1 min-w-48 bg-white border-ink/25 rounded-lg h-10 px-3 focus:border-pine focus:ring-pine">
                    <button type="button" (click)="c.paleta = !c.paleta" class="text-xs uppercase tracking-[0.15em] underline underline-offset-4 hover:text-wine">{{ c.paleta ? 'Cerrar paleta' : 'Paleta' }}</button>
                    <button type="button" (click)="quitarColor(i)" class="text-xs uppercase tracking-[0.15em] text-red-700 hover:underline">Quitar color</button>
                  </div>
                  @if (sugerencias(c); as sug) {
                    @if (sug.length) {
                      <div class="mt-3 flex flex-wrap gap-2" role="listbox" aria-label="Colores sugeridos">
                        @for (x of sug; track x.nombre) {
                          <button type="button" (click)="elegirColor(c, x)" role="option"
                                  class="flex items-center gap-2 px-3 h-9 border border-ink/20 rounded-full text-sm hover:border-ink bg-white">
                            <span class="w-4 h-4 rounded-full border border-ink/20" [style.background]="x.hex"></span>{{ x.nombre }}
                          </button>
                        }
                      </div>
                    }
                  }
                  @if (c.paleta) {
                    <div class="mt-3 grid grid-cols-6 sm:grid-cols-9 gap-3">
                      @for (x of paleta; track x.nombre) {
                        <button type="button" (click)="elegirColor(c, x); c.paleta = false" [title]="x.nombre" [attr.aria-label]="x.nombre" class="group text-center">
                          <span class="block w-9 h-9 mx-auto rounded-full border border-ink/25 group-hover:ring-2 group-hover:ring-ink/30" [style.background]="x.hex"></span>
                          <span class="mt-1 block text-[10px] leading-tight text-ink-soft">{{ x.nombre }}</span>
                        </button>
                      }
                    </div>
                  }
                  <div class="mt-3 flex flex-wrap gap-2">
                    @for (t of c.tallas; track $index; let j = $index) {
                      <div class="flex items-center gap-1 border border-ink/20 rounded-lg bg-white pl-2 pr-1 h-10">
                        <input [(ngModel)]="t.talla" maxlength="40" aria-label="Talla" class="w-14 border-0 p-0 text-sm text-center focus:ring-0">
                        <input type="number" min="0" max="9999" [(ngModel)]="t.unidades" aria-label="Unidades" class="w-16 border-0 border-l border-ink/15 py-0 text-sm text-center focus:ring-0">
                        <span class="text-[10px] text-ink-soft">uds.</span>
                        <button type="button" (click)="quitarTalla(c, j)" aria-label="Quitar talla" class="w-6 h-6 text-ink-soft hover:text-red-700">×</button>
                      </div>
                    }
                  </div>
                  <div class="mt-3 flex flex-wrap gap-2 items-center text-xs">
                    <span class="text-ink-soft">Añadir:</span>
                    @for (pr of presets; track pr.nombre) {
                      <button type="button" (click)="anadirPreset(c, pr.tallas)" class="px-3 h-8 border border-ink/25 rounded-full hover:border-ink">{{ pr.nombre }}</button>
                    }
                    <button type="button" (click)="c.tallas.push({ talla: '', unidades: 0 })" class="px-3 h-8 border border-ink/25 rounded-full hover:border-ink">+ Otra talla</button>
                  </div>
                </div>
              }
            </div>
            <button type="button" (click)="anadirColor()" class="mt-3 px-5 h-10 border border-ink/25 rounded-full uppercase tracking-[0.2em] text-xs hover:border-ink">+ Añadir color</button>
          </div>

          <!-- FOTOS -->
          <div>
            <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Fotos (la primera es la principal)</p>
            <div class="mt-3 flex flex-wrap gap-3">
              @if (!fotosGuardadas().length && fotoActual()) {
                <div class="relative w-24">
                  <img [src]="fotoActual()" alt="" class="w-24 h-32 object-cover rounded-lg">
                  <span class="absolute left-1 top-1 bg-white/90 text-[10px] px-1.5 rounded">Principal</span>
                  <p class="mt-1 text-[11px] text-ink-soft">Foto actual</p>
                </div>
              }
              @for (fid of fotosGuardadas(); track fid; let k = $index) {
                <div class="relative w-24">
                  <img [src]="svc.fotoUrl(fid)" alt="" class="w-24 h-32 object-cover rounded-lg">
                  @if (k === 0) { <span class="absolute left-1 top-1 bg-white/90 text-[10px] px-1.5 rounded">Principal</span> }
                  <div class="mt-1 flex justify-between text-[11px]">
                    @if (k > 0) { <button type="button" (click)="hacerPrincipal(fid)" class="underline">Principal</button> } @else { <span></span> }
                    <button type="button" (click)="borrarFoto(fid)" class="underline text-red-700">Quitar</button>
                  </div>
                </div>
              }
              @for (n of fotosNuevas(); track n.vista; let k = $index) {
                <div class="relative w-24">
                  <img [src]="n.vista" alt="" class="w-24 h-32 object-cover rounded-lg opacity-80">
                  <span class="absolute left-1 top-1 bg-white/90 text-[10px] px-1.5 rounded">Sin guardar</span>
                  <button type="button" (click)="quitarNueva(k)" class="mt-1 text-[11px] underline text-red-700">Quitar</button>
                </div>
              }
              <label class="w-24 h-32 border-2 border-dashed border-ink/30 rounded-lg grid place-items-center text-center text-xs text-ink-soft cursor-pointer hover:border-wine hover:text-wine">
                <span>{{ preparando() ? 'Preparando…' : '+ Añadir foto' }}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only" (change)="elegirFotos($event)">
              </label>
            </div>
            <p class="mt-2 text-xs text-ink-soft">Se reducen solas. Las fotos nuevas se suben al pulsar Guardar.</p>
          </div>
        </div>

        <div class="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" (click)="guardar()" [disabled]="guardando() || preparando()" class="btn btn-dark px-8 h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">
            {{ guardando() ? 'Guardando…' : 'Guardar prenda' }}
          </button>
          <button type="button" (click)="cancelar()" class="px-6 h-12 border border-ink/25 rounded-full uppercase tracking-[0.2em] text-xs hover:border-ink">Cancelar</button>
          @if (idEdicion()) {
            <button type="button" (click)="eliminar()" class="ml-auto px-6 h-12 border border-red-700/50 text-red-700 rounded-full uppercase tracking-[0.2em] text-xs hover:bg-red-50">Eliminar prenda</button>
          }
        </div>
      </div>
    }
  `
})
export class PrendasAdmin implements OnInit, OnDestroy {
  svc = inject(CatalogoAdminService);
  private tienda = inject(TiendaService);
  mostrarSubfiltros = signal(false);
  nuevoSubfiltro: Record<string, string> = {};
  conSubfiltros = computed(() => this.categorias.map(c => ({ categoria: c, lista: (this.tienda.subfiltros() ?? []).filter(s => s.categoria === c) })));

  categorias = CATEGORIAS;
  presets = PRESETS;
  paleta = PALETA;
  prendas = signal<PrendaAdmin[]>([]);
  q = signal('');
  cargando = signal(false);
  guardando = signal(false);
  preparando = signal(false);
  mensaje = signal('');
  error = signal('');

  editando = signal(false);
  idEdicion = signal<number | null>(null);
  fotosGuardadas = signal<number[]>([]);
  fotoActual = signal<string | null>(null);
  fotosNuevas = signal<FotoNueva[]>([]);
  f = this.vacio();
  enDescuento = false;
  colores: ColorForm[] = [];

  tiendas = [{ id: 'mimi', texto: 'Prendas MiMi' }, { id: 'kids', texto: 'Prendas MiMi Kids' }];
  tienda_ = signal('mimi');

  filtradas = computed(() => {
    const t = this.norm(this.q());
    const sel = this.tienda_();
    return this.prendas().filter(p => (sel === 'kids') === (p.categoria === 'MiMi Kids') && (!t || this.norm(p.nombre + ' ' + p.categoria + ' ' + (p.tipo ?? '')).includes(t)));
  });

  ngOnInit() { this.cargar(); }
  ngOnDestroy() { this.fotosNuevas().forEach(n => URL.revokeObjectURL(n.vista)); }

  private norm(t: string) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }

  private vacio(): PrendaForm {
    return { nombre: '', categoria: 'Ropa', tipo: '', precio: 0, descuento: 10, descripcion: '', nuevo: true, destacado: false, activo: true, variantes: [] };
  }

  tipos() {
    return this.tienda.tipos()[this.f.categoria] ?? [];
  }

  precioFinal() { return Math.round(this.f.precio * (100 - (this.f.descuento || 0))) / 100; }

  unidades(p: PrendaAdmin) { return p.variantes.reduce((t, v) => t + v.unidades, 0); }

  miniatura(p: PrendaAdmin): string | null {
    return p.fotos.length ? this.svc.fotoUrl(p.fotos[0]) : p.imagenFija;
  }

  async cargar() {
    this.cargando.set(true);
    try { this.prendas.set(await this.svc.lista()); }
    catch (e) { this.error.set(mensajeError(e, 'No se han podido cargar las prendas.')); }
    finally { this.cargando.set(false); }
  }

  async anadirSubfiltro(categoria: string) {
    const nombre = (this.nuevoSubfiltro[categoria] ?? '').trim();
    if (!nombre) return;
    this.limpiarMensajes();
    try {
      await this.svc.anadirSubfiltro(categoria, nombre);
      this.nuevoSubfiltro[categoria] = '';
      this.tienda.cargarSubfiltros();
    } catch (e) { this.error.set(mensajeError(e)); }
  }

  async quitarSubfiltro(s: Subfiltro) {
    this.limpiarMensajes();
    if (!confirm(`¿Quitar el subfiltro «${s.nombre}» de ${s.categoria}?`)) return;
    try {
      await this.svc.quitarSubfiltro(s.id);
      this.tienda.cargarSubfiltros();
    } catch (e) { this.error.set(mensajeError(e)); }
  }

  nueva() {
    this.limpiarMensajes();
    this.f = this.vacio();
    this.f.categoria = this.tienda_() === 'kids' ? 'MiMi Kids' : 'Ropa';
    this.enDescuento = false;
    this.colores = [{ nombre: '', hex: '#222222', tallas: [] }];
    this.idEdicion.set(null);
    this.fotosGuardadas.set([]);
    this.fotoActual.set(null);
    this.descartarNuevas();
    this.editando.set(true);
  }

  editar(p: PrendaAdmin) {
    this.limpiarMensajes();
    this.f = {
      nombre: p.nombre, categoria: p.categoria, tipo: p.tipo ?? '', precio: p.precio, descuento: p.descuento || 10,
      descripcion: p.descripcion, nuevo: p.nuevo, destacado: p.destacado, activo: p.activo, variantes: [],
    };
    this.enDescuento = p.descuento > 0;
    const grupos: ColorForm[] = [];
    for (const v of p.variantes) {
      let g = grupos.find(x => x.nombre === v.color);
      if (!g) { g = { nombre: v.color, hex: v.hex, tallas: [] }; grupos.push(g); }
      g.tallas.push({ talla: v.talla, unidades: v.unidades });
    }
    this.colores = grupos;
    this.idEdicion.set(p.id);
    this.fotosGuardadas.set([...p.fotos]);
    this.fotoActual.set(p.imagenFija);
    this.descartarNuevas();
    this.editando.set(true);
  }

  cancelar() { this.editando.set(false); this.descartarNuevas(); }

  /** Colores de la paleta que encajan con lo que se va escribiendo. */
  sugerencias(c: ColorForm) {
    const t = this.norm(c.nombre);
    if (!t) return [];
    return PALETA.filter(x => this.norm(x.nombre).includes(t) && this.norm(x.nombre) !== t).slice(0, 10);
  }

  elegirColor(c: ColorForm, x: { nombre: string; hex: string }) { c.nombre = x.nombre; c.hex = x.hex; }

  /** Si el nombre escrito es justo uno de la paleta, pone también su tono. */
  autoColor(c: ColorForm) {
    const t = this.norm(c.nombre);
    const x = PALETA.find(p => this.norm(p.nombre) === t);
    if (x) c.hex = x.hex;
  }

  anadirColor() { this.colores.push({ nombre: '', hex: '#222222', tallas: [] }); }
  quitarColor(i: number) { this.colores.splice(i, 1); }
  quitarTalla(c: ColorForm, j: number) { c.tallas.splice(j, 1); }
  anadirPreset(c: ColorForm, tallas: string[]) {
    for (const t of tallas) if (!c.tallas.some(x => x.talla === t)) c.tallas.push({ talla: t, unidades: 0 });
  }

  // ----- fotos -----
  async elegirFotos(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const lista = Array.from(input.files ?? []);
    input.value = '';
    this.error.set('');
    this.preparando.set(true);
    try {
      for (const a of lista) {
        if (this.fotosGuardadas().length + this.fotosNuevas().length >= 8) { this.error.set('Máximo 8 fotos por prenda.'); break; }
        if (!/^image\/(jpeg|png|webp)$/.test(a.type)) { this.error.set('Solo se admiten fotos JPG, PNG o WebP.'); continue; }
        try {
          const c = await comprimirFoto(a, 1600);
          this.fotosNuevas.update(l => [...l, { archivo: c, vista: URL.createObjectURL(c) }]);
        } catch { this.error.set('No se ha podido preparar una de las fotos.'); }
      }
    } finally { this.preparando.set(false); }
  }

  quitarNueva(k: number) {
    const n = this.fotosNuevas()[k];
    if (n) URL.revokeObjectURL(n.vista);
    this.fotosNuevas.update(l => l.filter((_, i) => i !== k));
  }

  private descartarNuevas() {
    this.fotosNuevas().forEach(n => URL.revokeObjectURL(n.vista));
    this.fotosNuevas.set([]);
  }

  async hacerPrincipal(fotoId: number) {
    const id = this.idEdicion();
    if (!id) return;
    try {
      await this.svc.fotoPrincipal(id, fotoId);
      this.fotosGuardadas.update(l => [fotoId, ...l.filter(x => x !== fotoId)]);
    } catch (e) { this.error.set(mensajeError(e)); }
  }

  async borrarFoto(fotoId: number) {
    const id = this.idEdicion();
    if (!id || !confirm('¿Quitar esta foto?')) return;
    try {
      await this.svc.borrarFoto(id, fotoId);
      this.fotosGuardadas.update(l => l.filter(x => x !== fotoId));
    } catch (e) { this.error.set(mensajeError(e)); }
  }

  // ----- guardar y eliminar -----
  async guardar() {
    this.limpiarMensajes();
    const variantes = this.colores.flatMap(c => c.tallas
      .filter(t => t.talla.trim())
      .map(t => ({ color: c.nombre.trim(), hex: c.hex, talla: t.talla.trim(), unidades: Math.max(0, Math.floor(Number(t.unidades) || 0)) })));
    if (!this.f.nombre.trim()) return this.error.set('Escribe el título de la prenda.');
    if (!(Number(this.f.precio) > 0)) return this.error.set('Pon el precio.');
    if (this.enDescuento && !(this.f.descuento >= 1 && this.f.descuento <= 90)) return this.error.set('El descuento debe estar entre 1 y 90 %.');
    if (!variantes.length) return this.error.set('Añade al menos un color con una talla.');
    if (variantes.some(v => !v.color)) return this.error.set('Pon nombre a todos los colores.');
    const datos: PrendaForm = { ...this.f, precio: Number(this.f.precio), descuento: this.enDescuento ? Number(this.f.descuento) : 0, variantes };

    this.guardando.set(true);
    try {
      let id = this.idEdicion();
      if (id) await this.svc.actualizar(id, datos); else id = await this.svc.crear(datos);
      const nuevas = this.fotosNuevas();
      if (nuevas.length) {
        try { await this.svc.subirFotos(id, nuevas.map(n => n.archivo)); }
        catch (e) { this.error.set('La prenda se ha guardado, pero las fotos no: ' + mensajeError(e)); }
      }
      await this.cargar();
      if (!this.error()) {
        this.mensaje.set(this.idEdicion() ? 'Prenda guardada.' : 'Prenda añadida.');
        this.editando.set(false);
        this.descartarNuevas();
      } else {
        const p = this.prendas().find(x => x.id === id);
        if (p) this.editar(p);
      }
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally { this.guardando.set(false); }
  }

  async eliminar() {
    const id = this.idEdicion();
    if (!id || !confirm('¿Eliminar esta prenda y sus fotos? No se puede deshacer. (Si solo quieres quitarla de la tienda, desmarca "Visible en la tienda".)')) return;
    try {
      await this.svc.eliminar(id);
      this.editando.set(false);
      await this.cargar();
      this.mensaje.set('Prenda eliminada.');
    } catch (e) { this.error.set(mensajeError(e)); }
  }

  private limpiarMensajes() { this.mensaje.set(''); this.error.set(''); }
}
