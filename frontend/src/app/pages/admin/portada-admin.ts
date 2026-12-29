import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { mensajeError } from '../../services/auth.service';
import { HUECOS, PortadaService } from '../../services/portada.service';
import { TiendaService } from '../../services/tienda.service';
import { comprimirFoto } from '../../services/opiniones.service';

/** Las dos fotos grandes de la portada de la home. */
@Component({
  selector: 'app-portada-admin',
  imports: [FormsModule],
  template: `
    <div class="flex flex-wrap gap-2" role="tablist" aria-label="Secciones de fotos">
      @for (s of secciones; track s.id) {
        <button type="button" role="tab" [attr.aria-selected]="seccion() === s.id" (click)="seccion.set(s.id)"
                class="px-5 h-10 rounded-full border text-xs uppercase tracking-[0.15em] transition-colors"
                [class]="seccion() === s.id ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ s.nombre }}</button>
      }
    </div>
    @if (error()) { <p class="mt-4 text-sm text-red-700 bg-red-50 rounded-lg px-4 py-2" role="alert">{{ error() }}</p> }
    @if (mensaje()) { <p class="mt-4 text-sm text-pine bg-pine/10 rounded-lg px-4 py-2" role="status">{{ mensaje() }}</p> }

    @if (seccion() === 'portada') {
    <h2 class="mt-8 text-2xl uppercase">Portada</h2>
    <p class="mt-1 text-sm text-ink-soft max-w-2xl">Elige cómo quieres la portada de la página de inicio. En el móvil siempre se ve solo la primera foto.</p>

    <div class="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Número de fotos">
      <button type="button" role="tab" [attr.aria-selected]="portada.modo() === 'una'" (click)="cambiarModo('una')"
              class="px-5 h-10 rounded-full border text-xs uppercase tracking-[0.2em] transition-colors"
              [class]="portada.modo() === 'una' ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">Una foto</button>
      <button type="button" role="tab" [attr.aria-selected]="portada.modo() === 'dos'" (click)="cambiarModo('dos')"
              class="px-5 h-10 rounded-full border text-xs uppercase tracking-[0.2em] transition-colors"
              [class]="portada.modo() === 'dos' ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">Dos fotos</button>
    </div>

    <div class="mt-4 max-w-2xl rounded-xl bg-blush/50 px-4 py-3 text-sm">
      @if (portada.modo() === 'una') {
        <p><strong class="font-medium">Cómo hacer la foto con el iPhone:</strong></p>
        <ol class="mt-1 list-decimal pl-5 space-y-0.5">
          <li>Pon el iPhone <strong class="font-medium">en horizontal</strong>.</li>
          <li>En la app Cámara, pulsa la flechita <strong class="font-medium">^</strong> de arriba y cambia <strong class="font-medium">4:3</strong> por <strong class="font-medium">16:9</strong>.</li>
          <li>Pon lo importante (la prenda, la modelo) en el <strong class="font-medium">centro</strong>, con aire alrededor.</li>
        </ol>
        <p class="mt-2 text-ink-soft">En el móvil de la clienta solo se ve el centro de la foto, así que no dejes nada importante en los lados.</p>
      } @else {
        <p><strong class="font-medium">Cómo hacer cada foto con el iPhone:</strong></p>
        <ol class="mt-1 list-decimal pl-5 space-y-0.5">
          <li>En la app Cámara, modo <strong class="font-medium">Foto</strong>.</li>
          <li>Pulsa la flechita <strong class="font-medium">^</strong> de arriba y cambia <strong class="font-medium">4:3</strong> por <strong class="font-medium">1:1</strong> (cuadrada).</li>
          <li>Haz las dos fotos iguales (las dos cuadradas) y con lo importante en el <strong class="font-medium">centro</strong>.</li>
        </ol>
        <p class="mt-2 text-ink-soft">En el ordenador se ven las dos juntas. En el móvil solo se ve la de la izquierda, un poco recortada por los lados.</p>
      }
      <p class="mt-1 text-ink-soft">Las fotos se reducen solas para que carguen rápido (máximo 1 MB).</p>
    </div>

    <div class="mt-6 grid gap-8 max-w-3xl" [class]="portada.modo() === 'dos' ? 'sm:grid-cols-2' : ''">
      @for (pos of posiciones(); track pos) {
        <div>
          <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">{{ portada.modo() === 'una' ? 'Foto de portada' : (pos === 1 ? 'Foto izquierda' : 'Foto derecha') }}</p>
          <div class="mt-2 bg-stone rounded-xl overflow-hidden" [class]="portada.modo() === 'una' ? 'aspect-video' : 'aspect-square'">
            <img [src]="portada.url(pos)" alt="" class="w-full h-full object-cover">
          </div>
          <div class="mt-3 flex flex-wrap items-center gap-3">
            <label class="btn btn-dark px-5 h-10 inline-flex items-center uppercase tracking-[0.2em] text-xs cursor-pointer">
              {{ ocupada() === pos ? 'Subiendo…' : 'Cambiar foto' }}
              <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" (change)="subir(pos, $event)">
            </label>
            @if (portada.personalizada(pos)) {
              <button type="button" (click)="restaurar(pos)" class="text-xs uppercase tracking-[0.15em] underline underline-offset-4 text-ink-soft hover:text-wine">Volver a la de siempre</button>
            }
          </div>
        </div>
      }
    </div>

    }

    @for (g of grupos; track g.nombre) {
      @if (seccion() === g.nombre) {
      <div class="mt-8">
        <h2 class="text-2xl uppercase">{{ g.nombre }}</h2>
        <p class="mt-1 text-sm text-ink-soft max-w-2xl">Pulsa «Cambiar foto» en la que quieras. Si no subes ninguna, se queda la de siempre.</p>
        <div class="mt-5 grid gap-6 grid-cols-2 sm:grid-cols-3 max-w-4xl">
          @for (h of g.huecos; track h.id) {
            <div>
              <div class="bg-stone rounded-xl overflow-hidden" [class]="h.aspecto">
                <img [src]="portada.url(h.id)" alt="" class="w-full h-full object-cover">
              </div>
              <p class="mt-2 text-sm font-medium">{{ h.titulo }}</p>
              <p class="text-xs text-ink-soft">{{ h.consejo }}</p>
              <div class="mt-2 flex flex-wrap items-center gap-3">
                <label class="btn btn-dark px-4 h-9 inline-flex items-center uppercase tracking-[0.15em] text-[11px] cursor-pointer">
                  {{ ocupada() === h.id ? 'Subiendo…' : 'Cambiar foto' }}
                  <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" (change)="subir(h.id, $event)">
                </label>
                @if (portada.personalizada(h.id)) {
                  <button type="button" (click)="restaurar(h.id)" class="text-[11px] uppercase tracking-[0.12em] underline underline-offset-4 text-ink-soft hover:text-wine">La de siempre</button>
                }
              </div>
            </div>
          }
        </div>
      </div>
      }
    }

    @if (seccion() === 'descuentos') {
    <div class="mt-8 max-w-2xl">
      <h2 class="text-2xl uppercase">Cartel de descuentos</h2>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <span class="text-sm">«Descuentos hasta</span>
        <input type="number" min="1" max="90" [ngModel]="descuentoMax()" (ngModelChange)="descuentoMax.set($event)" name="descuentoMax" aria-label="Porcentaje del cartel de descuentos"
               class="w-20 bg-white border-ink/25 rounded-lg h-10 px-3 text-center focus:border-pine focus:ring-pine">
        <span class="text-sm">%»</span>
        <button type="button" (click)="guardarDescuentoMax()" class="px-5 h-10 border border-ink/25 rounded-full uppercase tracking-[0.2em] text-xs hover:border-ink">Guardar</button>
      </div>
      <p class="mt-2 text-xs text-ink-soft">Ojo: este número se cambia también en la sección de descuentos de la página de inicio (el título «Descuentos hasta…»), no solo en el cartel de arriba.</p>
    </div>
    }
  `
})
export class PortadaAdmin implements OnInit {
  portada = inject(PortadaService);
  private http = inject(HttpClient);
  error = signal('');
  mensaje = signal('');
  ocupada = signal(0);
  seccion = signal('portada');

  grupos = Array.from(
    HUECOS.filter(h => h.id > 2).reduce((m, h) => m.set(h.grupo, [...(m.get(h.grupo) ?? []), h]), new Map<string, typeof HUECOS>()),
    ([nombre, huecos]) => ({ nombre, huecos }));

  get secciones() {
    return [
      { id: 'portada', nombre: 'Portada' },
      ...this.grupos.map(g => ({ id: g.nombre, nombre: g.nombre === 'Inicio' ? 'Inicio' : g.nombre === 'Sobre nosotras (página)' ? 'Sobre nosotras' : g.nombre })),
      { id: 'descuentos', nombre: 'Descuentos' },
    ];
  }

  posiciones = computed(() => this.portada.modo() === 'una' ? [1] : [1, 2]);

  tienda = inject(TiendaService);
  descuentoMax = signal<number>(20);
  private _sinc = effect(() => this.descuentoMax.set(this.tienda.descuentoMax()));

  async guardarDescuentoMax() {
    this.error.set(''); this.mensaje.set('');
    const n = Math.round(Number(this.descuentoMax()));
    if (!n || n < 1 || n > 90) { this.error.set('Pon un número entre 1 y 90.'); return; }
    try {
      await firstValueFrom(this.http.put<void>(`${environment.apiUrl}/api/admin/ajustes/descuento/${n}`, {}));
      this.tienda.cargarAjustes();
      this.mensaje.set(`Cartel actualizado: «Descuentos hasta ${n}%», arriba y en la sección de descuentos de la home.`);
    } catch (e) { this.error.set(mensajeError(e)); }
  }

  ngOnInit() { this.portada.cargar(); }

  async cambiarModo(modo: 'una' | 'dos') {
    if (this.portada.modo() === modo) return;
    this.error.set(''); this.mensaje.set('');
    try {
      await firstValueFrom(this.http.put<void>(`${environment.apiUrl}/api/admin/portada/modo/${modo}`, {}));
      await this.portada.cargar();
      this.mensaje.set(modo === 'una' ? 'Portada con una foto.' : 'Portada con dos fotos.');
    } catch (e) { this.error.set(mensajeError(e)); }
  }

  async subir(pos: number, ev: Event) {
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    this.error.set(''); this.mensaje.set(''); this.ocupada.set(pos);
    try {
      const f = await comprimirFoto(archivo, pos <= 2 ? 1920 : 1400);
      const d = new FormData();
      d.append('foto', f, f.name);
      await firstValueFrom(this.http.put<void>(`${environment.apiUrl}/api/admin/portada/${pos}`, d));
      await this.portada.cargar();
      this.mensaje.set('Foto de portada cambiada.');
    } catch (e) { this.error.set(mensajeError(e, 'No se ha podido subir la foto.')); } finally { this.ocupada.set(0); }
  }

  async restaurar(pos: number) {
    this.error.set(''); this.mensaje.set('');
    try {
      await firstValueFrom(this.http.delete<void>(`${environment.apiUrl}/api/admin/portada/${pos}`));
      await this.portada.cargar();
      this.mensaje.set('Vuelve a salir la foto de siempre.');
    } catch (e) { this.error.set(mensajeError(e)); }
  }
}
