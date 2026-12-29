import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TiendaService, Producto } from '../../services/tienda.service';
import { AuthService, mensajeError } from '../../services/auth.service';
import { OpinionesService, comprimirFoto } from '../../services/opiniones.service';

interface FotoElegida { archivo: File; vista: string; }

/** Formulario para que una clienta (con cuenta) suba su opinión con fotos. */
@Component({
  selector: 'app-opinion-nueva',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="max-w-xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
      <p class="font-script text-3xl text-pine">Clientas MiMi</p>
      <h1 class="text-4xl sm:text-5xl uppercase">Comparte tu look</h1>
      <p class="mt-3 text-sm text-ink-soft">Cuéntanos qué tal te queda y, si quieres, súbenos tus fotos. Las revisamos y aparecerán en la web.</p>

      @if (enviado()) {
        <div class="mt-8 bg-blush/60 rounded-xl px-5 py-6" role="status">
          <p class="font-display text-2xl text-wine">¡Gracias!</p>
          <p class="mt-2 text-sm">{{ enviado() }}</p>
          <a routerLink="/" fragment="opiniones" class="btn btn-dark inline-block mt-5 px-6 py-3 text-xs uppercase tracking-[0.2em]">Volver al inicio</a>
        </div>
      } @else {
        <form class="mt-8 space-y-6" (ngSubmit)="enviar()" novalidate>
          <label class="block">
            <span class="text-xs uppercase tracking-[0.2em]">Tu nombre</span>
            <input [(ngModel)]="nombre" name="nombre" maxlength="60" autocomplete="given-name" placeholder="Ana M."
                   class="mt-2 w-full bg-white border-ink/25 rounded-lg h-11 px-4 focus:border-pine focus:ring-pine">
            <span class="mt-1 block text-xs text-ink-soft">Es el nombre que saldrá en tu opinión. Puedes cambiarlo.</span>
          </label>

          <div>
            <span class="text-xs uppercase tracking-[0.2em]">Prenda</span>

            @if (elegida(); as p) {
              <div class="mt-2 flex items-center gap-3 border border-wine/40 bg-white rounded-lg p-2 pr-4">
                @if (p.imagen) { <img [src]="p.imagen" alt="" class="w-12 h-16 object-cover rounded"> }
                <span class="flex-1 text-sm">{{ p.nombre }}</span>
                <button type="button" (click)="cambiar()" class="text-xs uppercase tracking-[0.15em] underline underline-offset-4 hover:text-wine">Cambiar</button>
              </div>
            } @else {
              @if (compras().length) {
                <p class="mt-2 text-sm text-ink-soft">Prendas que has comprado en MiMi:</p>
                <div class="mt-2 flex gap-3 overflow-x-auto pb-2">
                  @for (c of compras(); track c.id) {
                    <button type="button" (click)="elegirProducto(c.id)" class="shrink-0 w-24 text-left group">
                      <span class="block w-24 h-32 overflow-hidden bg-stone rounded-lg border-2 border-transparent group-hover:border-wine">
                        @if (c.imagen) { <img [src]="c.imagen" [alt]="c.nombre" class="w-full h-full object-cover"> }
                      </span>
                      <span class="mt-1 block text-[11px] leading-tight line-clamp-2">{{ c.nombre }}</span>
                    </button>
                  }
                </div>
                <p class="mt-3 text-sm text-ink-soft">¿Es otra prenda? Búscala aquí:</p>
              }
              <div class="relative mt-2">
                <input type="search" name="busqueda" [ngModel]="busqueda()" (ngModelChange)="busqueda.set($event)" autocomplete="off"
                       placeholder="Escribe: chaqueta, vaquero, blusa…" aria-label="Buscar prenda"
                       class="w-full bg-white border-ink/25 rounded-lg h-11 px-4 focus:border-pine focus:ring-pine">
                @if (busqueda().trim()) {
                  <ul class="absolute z-20 left-0 right-0 mt-1 max-h-72 overflow-y-auto bg-white border border-ink/15 rounded-lg shadow-lg" role="listbox">
                    @for (r of resultados(); track r.id) {
                      <li>
                        <button type="button" (click)="elegirProducto(r.id)" role="option" class="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-blush/40">
                          @if (r.imagen) { <img [src]="r.imagen" alt="" class="w-10 h-12 object-cover rounded"> }
                          <span class="text-sm">{{ r.nombre }}</span>
                        </button>
                      </li>
                    } @empty {
                      <li class="px-4 py-3 text-sm text-ink-soft">No encontramos ninguna prenda con eso.</li>
                    }
                  </ul>
                }
              </div>
            }
          </div>

          <fieldset>
            <legend class="text-xs uppercase tracking-[0.2em]">Tu valoración</legend>
            <div class="mt-2 flex gap-1" role="radiogroup" aria-label="Estrellas">
              @for (i of [1, 2, 3, 4, 5]; track i) {
                <button type="button" (click)="estrellas.set(i)" (mouseenter)="hover.set(i)" (mouseleave)="hover.set(0)"
                        role="radio" [attr.aria-checked]="estrellas() === i" [attr.aria-label]="i + (i === 1 ? ' estrella' : ' estrellas')"
                        class="p-1 text-wine">
                  <svg viewBox="0 0 24 24" class="w-9 h-9" aria-hidden="true" [attr.fill]="i <= (hover() || estrellas()) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
                    <path d="M12 2.8l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.7l-5.8 3.1 1.1-6.5L2.6 9.7l6.5-.9z"/>
                  </svg>
                </button>
              }
            </div>
          </fieldset>

          <label class="block">
            <span class="text-xs uppercase tracking-[0.2em]">Tu opinión</span>
            <textarea name="texto" [(ngModel)]="texto" rows="4" maxlength="600" placeholder="Talla, tejido, cómo te queda…"
                      class="mt-2 w-full bg-white border-ink/25 rounded-lg px-4 py-3 focus:border-pine focus:ring-pine"></textarea>
            <span class="text-xs text-ink-soft">{{ texto.length }}/600</span>
          </label>

          <div>
            <span class="text-xs uppercase tracking-[0.2em]">Tus fotos (opcional, hasta 5)</span>
            <div class="mt-2 flex flex-wrap gap-3">
              @for (f of fotos(); track f.vista; let i = $index) {
                <div class="relative w-24 h-32">
                  <img [src]="f.vista" alt="" class="w-full h-full object-cover rounded-lg">
                  <button type="button" (click)="quitar(i)" aria-label="Quitar foto"
                          class="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-ink text-white grid place-items-center text-sm">×</button>
                </div>
              }
              @if (fotos().length < 5) {
                <label class="w-24 h-32 border-2 border-dashed border-ink/30 rounded-lg grid place-items-center text-center text-xs text-ink-soft cursor-pointer hover:border-wine hover:text-wine">
                  <span>{{ procesando() ? 'Preparando…' : '+ Añadir foto' }}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only" (change)="elegir($event)">
                </label>
              }
            </div>
            <p class="mt-2 text-xs text-ink-soft">Las fotos se reducen solas para que se suban rápido.</p>
          </div>

          @if (error()) { <p class="text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }

          <button type="submit" [disabled]="enviando() || procesando()" class="btn btn-dark w-full h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">
            {{ enviando() ? 'Enviando…' : 'Enviar mi opinión' }}
          </button>
        </form>
      }
    </section>
  `
})
export class OpinionNueva implements OnInit, OnDestroy {
  private tienda = inject(TiendaService);
  private srv = inject(OpinionesService);
  private auth = inject(AuthService);

  productos = signal<Producto[]>([]);
  productoId = 0;
  busqueda = signal('');
  private idsComprados = signal<number[]>([]);
  elegida = computed(() => this.productos().find(p => p.id === this.sel()) ?? null);
  private sel = signal(0);
  /** Prendas de sus pedidos (sin cancelar ni pendientes de pago). */
  compras = computed(() => this.idsComprados().map(id => this.productos().find(p => p.id === id)).filter((p): p is Producto => !!p));
  resultados = computed(() => {
    const palabras = quitarTildes(this.busqueda()).split(/\s+/).filter(Boolean);
    return this.productos().filter(p => { const n = quitarTildes(p.nombre); return palabras.every(w => n.includes(w)); }).slice(0, 30);
  });
  estrellas = signal(0);
  hover = signal(0);
  texto = '';
  nombre = '';
  fotos = signal<FotoElegida[]>([]);
  procesando = signal(false);
  enviando = signal(false);
  error = signal('');
  enviado = signal('');

  ngOnInit() {
    const u = this.auth.usuario();
    if (u) {
      const ap = (u.apellidos ?? '').trim();
      this.nombre = (u.nombre ?? '').trim() + (ap ? ' ' + ap.charAt(0).toUpperCase() + '.' : '');
    }
    this.auth.pedidos().then(ps => {
      const ids: number[] = [];
      for (const p of ps) {
        if (p.estado === 'cancelado' || p.estado === 'pendiente') continue;
        for (const l of p.lineas) if (!ids.includes(l.productoId)) ids.push(l.productoId);
      }
      this.idsComprados.set(ids);
    }).catch(() => {});
    this.tienda.productos().subscribe({
      next: p => this.productos.set(p),
      error: () => this.error.set('No se han podido cargar las prendas. Recarga la página.'),
    });
  }

  elegirProducto(id: number) { this.sel.set(id); this.productoId = id; this.busqueda.set(''); }
  cambiar() { this.sel.set(0); this.productoId = 0; }

  ngOnDestroy() { this.fotos().forEach(f => URL.revokeObjectURL(f.vista)); }

  async elegir(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const lista = Array.from(input.files ?? []);
    input.value = '';
    this.error.set('');
    this.procesando.set(true);
    try {
      for (const a of lista) {
        if (this.fotos().length >= 5) { this.error.set('Máximo 5 fotos.'); break; }
        if (!/^image\/(jpeg|png|webp)$/.test(a.type)) { this.error.set('Solo se admiten fotos JPG, PNG o WebP.'); continue; }
        try {
          const c = await comprimirFoto(a);
          this.fotos.update(l => [...l, { archivo: c, vista: URL.createObjectURL(c) }]);
        } catch { this.error.set('No se ha podido preparar una de las fotos. Prueba con otra.'); }
      }
    } finally { this.procesando.set(false); }
  }

  quitar(i: number) {
    const f = this.fotos()[i];
    if (f) URL.revokeObjectURL(f.vista);
    this.fotos.update(l => l.filter((_, k) => k !== i));
  }

  async enviar() {
    this.error.set('');
    if (!this.productoId) return this.error.set('Elige la prenda.');
    if (!this.estrellas()) return this.error.set('Elige de 1 a 5 estrellas.');
    if (!this.nombre.trim()) return this.error.set('Escribe tu nombre.');
    if (this.texto.trim().length < 10) return this.error.set('Cuéntanos un poco más (mínimo 10 letras).');
    const datos = new FormData();
    datos.append('nombre', this.nombre.trim());
    datos.append('productoId', String(this.productoId));
    datos.append('estrellas', String(this.estrellas()));
    datos.append('texto', this.texto.trim());
    this.fotos().forEach(f => datos.append('fotos', f.archivo, f.archivo.name));
    this.enviando.set(true);
    try {
      this.enviado.set((await this.srv.enviar(datos)).mensaje);
    } catch (e) {
      this.error.set(mensajeError(e, 'No se ha podido enviar. Inténtalo de nuevo.'));
    } finally { this.enviando.set(false); }
  }
}

function quitarTildes(t: string): string {
  return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}
