import { Component, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { inject } from '@angular/core';
import { mensajeError } from '../../services/auth.service';
import { CatalogoAdminService, PrendaAdmin } from '../../services/catalogo-admin.service';
import { OpinionesService, comprimirFoto } from '../../services/opiniones.service';

interface FotoNueva { archivo: File; vista: string; }

/** Formulario para que el admin añada a mano la opinión de una clienta (ya sale aprobada). */
@Component({
  selector: 'app-opinion-manual',
  imports: [FormsModule],
  template: `
    <div class="mb-6 border border-stone bg-white/70 rounded-xl p-5">
      <p class="font-display text-xl">Añadir opinión de una clienta</p>
      <p class="mt-1 text-sm text-ink-soft">Por ejemplo, una opinión que te mandó por WhatsApp o Instagram. Sale publicada directamente.</p>
      @if (error()) { <p class="mt-3 text-sm text-red-700 bg-red-50 rounded-lg px-4 py-2" role="alert">{{ error() }}</p> }
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <label class="block"><span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Nombre de la clienta</span>
          <input [(ngModel)]="nombre" name="nombre" maxlength="60" placeholder="Ana M." class="mt-1 w-full bg-white border-ink/25 rounded-lg h-11 px-3 focus:border-pine focus:ring-pine"></label>
        <label class="block"><span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Prenda</span>
          <select [(ngModel)]="productoId" name="producto" class="mt-1 w-full bg-white border-ink/25 rounded-lg h-11 px-3 focus:border-pine focus:ring-pine">
            <option [ngValue]="0">Elige una prenda…</option>
            @for (p of prendas(); track p.id) { <option [ngValue]="p.id">{{ p.nombre }}</option> }
          </select></label>
      </div>
      <div class="mt-4">
        <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Estrellas</span>
        <div class="mt-1 flex gap-1" role="radiogroup" aria-label="Estrellas">
          @for (n of [1,2,3,4,5]; track n) {
            <button type="button" (click)="estrellas = n" [attr.aria-label]="n + ' estrellas'" class="text-3xl leading-none" [class]="n <= estrellas ? 'text-wine' : 'text-ink/25'">★</button>
          }
        </div>
      </div>
      <label class="block mt-4"><span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Opinión</span>
        <textarea [(ngModel)]="texto" name="texto" rows="3" maxlength="600" class="mt-1 w-full bg-white border-ink/25 rounded-lg px-3 py-2 focus:border-pine focus:ring-pine"></textarea></label>
      <div class="mt-4 flex flex-wrap gap-3">
        @for (f of fotos(); track f.vista; let k = $index) {
          <div class="w-20">
            <img [src]="f.vista" alt="" class="w-20 h-28 object-cover rounded-lg">
            <button type="button" (click)="quitar(k)" class="mt-1 text-[11px] underline text-red-700">Quitar</button>
          </div>
        }
        <label class="w-20 h-28 border-2 border-dashed border-ink/30 rounded-lg grid place-items-center text-center text-xs text-ink-soft cursor-pointer hover:border-wine hover:text-wine">
          <span>{{ preparando() ? 'Preparando…' : '+ Foto' }}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only" (change)="elegir($event)">
        </label>
      </div>
      <div class="mt-5 flex gap-3">
        <button type="button" (click)="guardar()" [disabled]="guardando()" class="btn btn-dark px-6 h-11 uppercase tracking-[0.2em] text-xs">{{ guardando() ? 'Guardando…' : 'Publicar opinión' }}</button>
        <button type="button" (click)="cerrar.emit(false)" class="px-5 h-11 border border-ink/25 rounded-full uppercase tracking-[0.2em] text-xs hover:border-ink">Cancelar</button>
      </div>
    </div>
  `
})
export class OpinionManual implements OnInit {
  private catalogo = inject(CatalogoAdminService);
  private opiniones = inject(OpinionesService);
  cerrar = output<boolean>();

  prendas = signal<PrendaAdmin[]>([]);
  fotos = signal<FotoNueva[]>([]);
  error = signal('');
  guardando = signal(false);
  preparando = signal(false);
  nombre = '';
  productoId = 0;
  estrellas = 5;
  texto = '';

  async ngOnInit() {
    try { this.prendas.set(await this.catalogo.lista()); } catch (e) { this.error.set(mensajeError(e)); }
  }

  async elegir(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const archivos = Array.from(input.files ?? []);
    input.value = '';
    this.preparando.set(true);
    try {
      for (const a of archivos) {
        if (this.fotos().length >= 4) { this.error.set('Máximo 4 fotos.'); break; }
        const c = await comprimirFoto(a);
        this.fotos.update(l => [...l, { archivo: c, vista: URL.createObjectURL(c) }]);
      }
    } catch { this.error.set('No se ha podido preparar una de las fotos.'); } finally { this.preparando.set(false); }
  }

  quitar(k: number) { this.fotos.update(l => l.filter((_, i) => i !== k)); }

  async guardar() {
    this.error.set('');
    const d = new FormData();
    d.append('nombre', this.nombre);
    d.append('productoId', String(this.productoId));
    d.append('estrellas', String(this.estrellas));
    d.append('texto', this.texto);
    this.fotos().forEach(f => d.append('fotos', f.archivo, f.archivo.name));
    this.guardando.set(true);
    try { await this.opiniones.adminCrear(d); this.cerrar.emit(true); }
    catch (e) { this.error.set(mensajeError(e)); } finally { this.guardando.set(false); }
  }
}
