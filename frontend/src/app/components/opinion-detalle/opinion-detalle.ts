import { Component, HostListener, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Opinion, OpinionesService } from '../../services/opiniones.service';
import { Estrellas } from '../estrellas/estrellas';

/** Ventana con la opinión completa y todas las fotos de la clienta. */
@Component({
  selector: 'app-opinion-detalle',
  imports: [Estrellas, DatePipe, RouterLink],
  template: `
    <div class="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-6" role="dialog" aria-modal="true" [attr.aria-label]="'Opinión de ' + opinion().nombre">
      <div class="absolute inset-0 bg-ink/60" (click)="cerrar.emit()"></div>
      <div class="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-paper shadow-2xl rounded-2xl grid md:grid-cols-2">
        <button type="button" (click)="cerrar.emit()" aria-label="Cerrar"
                class="absolute top-2 right-2 z-10 w-10 h-10 grid place-items-center rounded-full bg-paper/90 hover:bg-stone">
          <span class="material-symbols-outlined" aria-hidden="true">close</span>
        </button>

        <div class="bg-stone">
          <div class="aspect-[3/4] md:aspect-auto md:h-full md:min-h-[28rem] overflow-hidden">
            <img [src]="fotos()[actual()]" [alt]="'Foto de ' + opinion().nombre + ' con ' + opinion().producto" class="w-full h-full object-cover">
          </div>
        </div>

        <div class="p-6 sm:p-8 flex flex-col">
          @if (fotos().length > 1) {
            <div class="flex gap-2 mb-5 overflow-x-auto">
              @for (f of fotos(); track f; let i = $index) {
                <button type="button" (click)="actual.set(i)" [attr.aria-label]="'Ver foto ' + (i + 1)" [attr.aria-current]="i === actual() ? 'true' : null"
                        class="shrink-0 w-16 h-20 overflow-hidden border-2 transition" [class]="i === actual() ? 'border-wine' : 'border-transparent opacity-70 hover:opacity-100'">
                  <img [src]="f" alt="" class="w-full h-full object-cover">
                </button>
              }
            </div>
          }
          <p class="text-[12px] tracking-[0.2em] uppercase">{{ opinion().producto }}</p>
          <div class="mt-2"><app-estrellas [valor]="opinion().estrellas" tam="w-5 h-5" /></div>
          <p class="mt-4 text-[15px] leading-relaxed whitespace-pre-line">{{ opinion().texto }}</p>
          <p class="mt-4 text-sm text-ink-soft">{{ opinion().nombre }} · {{ opinion().fecha | date: 'd MMM y' }}</p>
          <a [routerLink]="['/producto', opinion().productoId]" (click)="cerrar.emit()"
             class="mt-6 self-start text-xs uppercase tracking-[0.2em] underline underline-offset-4 hover:text-wine">Ver la prenda</a>
        </div>
      </div>
    </div>
  `
})
export class OpinionDetalle {
  srv = inject(OpinionesService);
  opinion = input.required<Opinion>();
  cerrar = output<void>();
  actual = signal(0);
  fotos = computed(() => this.srv.fotosDe(this.opinion()));

  @HostListener('document:keydown.escape') esc() { this.cerrar.emit(); }
}
