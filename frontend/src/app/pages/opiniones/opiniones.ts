import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Estrellas } from '../../components/estrellas/estrellas';
import { OpinionDetalle } from '../../components/opinion-detalle/opinion-detalle';
import { Opinion, OpinionesService } from '../../services/opiniones.service';
import { EJEMPLOS } from '../../services/opiniones-ejemplo';

/** Página con todas las valoraciones y opiniones de las clientas. */
@Component({
  selector: 'app-opiniones',
  imports: [RouterLink, Estrellas, OpinionDetalle],
  template: `
    <section class="max-w-7xl mx-auto px-4 lg:px-10 py-12 md:py-16">
      <p class="font-script text-4xl text-wine">Clientas MiMi</p>
      <h1 class="text-4xl sm:text-6xl uppercase">Valoraciones y opiniones</h1>

      @if (cargado() && opiniones().length) {
        <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
          <app-estrellas [valor]="media()" />
          <p class="text-sm text-ink-soft">{{ mediaTexto() }} de 5 · {{ opiniones().length }} {{ opiniones().length === 1 ? 'opinión' : 'opiniones' }}</p>
          <a routerLink="/opinion" class="text-wine text-[11px] uppercase tracking-[0.18em] underline underline-offset-4 hover:no-underline">Compartir mi opinión</a>
        </div>
      }

      @if (cargado() && !opiniones().length) {
        <p class="mt-10 text-ink-soft">Todavía no hay opiniones. ¡Sé la primera!</p>
        <a routerLink="/opinion" class="mt-4 inline-block text-wine text-[11px] uppercase tracking-[0.18em] underline underline-offset-4">Compartir mi opinión</a>
      }

      @if (cargado() && opiniones().length) {
        <div class="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar opiniones">
          @for (f of filtros; track f.id) {
            <button type="button" role="tab" [attr.aria-selected]="filtro() === f.id" (click)="filtro.set(f.id)"
                    class="px-5 h-10 rounded-full border text-xs uppercase tracking-[0.2em] transition-colors"
                    [class]="filtro() === f.id ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ f.texto }} ({{ cuenta(f.id) }})</button>
          }
        </div>
      }

      <div class="mt-10 grid gap-x-5 gap-y-10 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        @for (o of visibles(); track o.id) {
          <article class="group bg-white border border-stone rounded-xl overflow-hidden flex flex-col">
            @if (tieneFoto(o)) {
              <button type="button" (click)="ver.set(o)" [attr.aria-label]="'Ver la opinión de ' + o.nombre" class="block w-full aspect-[4/5] overflow-hidden bg-stone">
                <img [src]="opSrv.fotosDe(o)[0]" [alt]="o.producto" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
              </button>
            }
            <div class="p-4 flex flex-col flex-1">
              <div class="flex items-center gap-2.5">
                <span class="w-8 h-8 rounded-full bg-blush text-wine grid place-items-center text-sm font-medium" aria-hidden="true">{{ o.nombre.charAt(0).toUpperCase() }}</span>
                <span class="text-sm font-medium">{{ o.nombre }}</span>
              </div>
              <div class="mt-3"><app-estrellas [valor]="o.estrellas" /></div>
              <p class="mt-2 text-sm text-ink-soft" [class.line-clamp-3]="tieneFoto(o)">{{ o.texto }}</p>
              <p class="mt-3 text-[11px] tracking-[0.2em] uppercase">{{ o.producto }}</p>
              @if (tieneFoto(o)) {
                <button type="button" (click)="ver.set(o)" class="mt-3 self-start text-[11px] uppercase tracking-[0.2em] underline underline-offset-4 hover:text-wine">Ver más</button>
              }
            </div>
          </article>
        }
      </div>

      @if (ver(); as o) { <app-opinion-detalle [opinion]="o" (cerrar)="ver.set(null)" /> }
    </section>
  `
})
export class Opiniones implements OnInit {
  opSrv = inject(OpinionesService);
  opiniones = signal<Opinion[]>([]);
  cargado = signal(false);
  ver = signal<Opinion | null>(null);

  media = computed(() => {
    const l = this.opiniones();
    return l.length ? l.reduce((t, o) => t + o.estrellas, 0) / l.length : 0;
  });
  mediaTexto = computed(() => this.media().toFixed(1).replace('.', ','));

  filtros = [{ id: 'todas', texto: 'Todas' }, { id: 'con', texto: 'Con foto' }, { id: 'sin', texto: 'Sin foto' }];
  filtro = signal('todas');
  visibles = computed(() => this.opiniones().filter(o => this.filtro() === 'todas' || (this.filtro() === 'con') === this.tieneFoto(o)));
  cuenta(id: string) { return this.opiniones().filter(o => id === 'todas' || (id === 'con') === this.tieneFoto(o)).length; }

  tieneFoto(o: Opinion) { return this.opSrv.fotosDe(o).length > 0; }

  ngOnInit() {
    window.scrollTo(0, 0);
    this.opSrv.publicas()
      .then(l => this.opiniones.set(l.length || !environment.opinionesEjemplo ? l : EJEMPLOS))
      .catch(() => { if (environment.opinionesEjemplo) this.opiniones.set(EJEMPLOS); })
      .finally(() => this.cargado.set(true));
  }
}
