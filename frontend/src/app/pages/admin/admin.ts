import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, ESTADOS_PEDIDO, PedidoAdmin, ResumenAdmin, UsuarioAdmin, mensajeError } from '../../services/auth.service';

type Pestana = 'resumen' | 'pedidos' | 'usuarias';

/** Panel de administración: resumen, pedidos y usuarias. */
@Component({
  selector: 'app-admin',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  template: `
    <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-6">
      <p class="font-script text-3xl text-pine">Administración</p>
      <h1 class="text-4xl sm:text-5xl uppercase">Panel de MiMi</h1>

      <nav class="mt-8 flex flex-wrap gap-2" aria-label="Secciones del panel">
        @for (p of pestanas; track p.id) {
          <button type="button" (click)="ir(p.id)" [attr.aria-current]="pestana() === p.id ? 'page' : null"
                  class="px-5 py-2.5 text-xs uppercase tracking-[0.2em] border rounded-full transition"
                  [class]="pestana() === p.id ? 'bg-ink text-white border-ink' : 'border-ink/20 hover:border-ink'">{{ p.texto }}</button>
        }
        <a routerLink="/cuenta" class="px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-ink-soft hover:text-pine">← Mi cuenta</a>
      </nav>

      @if (mensaje()) { <p class="mt-5 text-sm bg-blush/60 rounded-lg px-4 py-3" role="status">{{ mensaje() }}</p> }
      @if (error()) { <p class="mt-5 text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }

      <div class="mt-8">
        @if (cargando()) { <p class="text-ink-soft" role="status">Cargando…</p> }

        <!-- RESUMEN -->
        @if (pestana() === 'resumen' && resumen(); as r) {
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="border border-stone bg-white/70 rounded-xl p-5">
              <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Ventas</p>
              <p class="mt-2 text-3xl font-display">{{ r.ventas | currency: 'EUR' : 'symbol' : '1.2-2' }}</p>
            </div>
            <button type="button" (click)="ir('pedidos')" class="text-left border border-stone bg-white/70 rounded-xl p-5 hover:border-ink transition">
              <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Pedidos</p>
              <p class="mt-2 text-3xl font-display">{{ r.pedidos }}</p>
              <p class="text-xs text-ink-soft mt-1">{{ r.pedidosPorEnviar }} por enviar</p>
            </button>
            <button type="button" (click)="ir('usuarias')" class="text-left border border-stone bg-white/70 rounded-xl p-5 hover:border-ink transition">
              <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Usuarias</p>
              <p class="mt-2 text-3xl font-display">{{ r.usuarios }}</p>
            </button>
            <div class="border border-stone bg-white/70 rounded-xl p-5">
              <p class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Nuevas (7 días)</p>
              <p class="mt-2 text-3xl font-display">{{ r.usuariasNuevasSemana }}</p>
            </div>
          </div>
        }

        <!-- PEDIDOS -->
        @if (pestana() === 'pedidos' && !cargando()) {
          <div class="flex flex-wrap items-center gap-3 mb-5">
            <label class="text-sm text-ink-soft" for="f-estado">Estado</label>
            <select id="f-estado" [(ngModel)]="filtroEstado" class="border-ink/25 rounded-lg h-10 pr-8 text-sm focus:border-pine focus:ring-pine">
              <option value="">Todos</option>
              @for (e of estados; track e) { <option [value]="e">{{ e }}</option> }
            </select>
            <span class="text-sm text-ink-soft">{{ pedidosFiltrados().length }} pedidos</span>
          </div>
          @if (pedidosFiltrados().length === 0) {
            <p class="text-ink-soft">No hay pedidos.</p>
          } @else {
            <div class="space-y-4">
              @for (p of pedidosFiltrados(); track p.referencia) {
                <article class="border border-stone bg-white/70 rounded-xl overflow-hidden">
                  <header class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-stone/50">
                    <div class="min-w-0">
                      <p class="text-sm font-medium tracking-wide">{{ p.referencia }}</p>
                      <p class="text-xs text-ink-soft">{{ p.fecha | date: 'd MMM y, HH:mm' }} · {{ p.clienteNombre ?? 'Compra sin cuenta' }} @if (p.clienteEmail) { · {{ p.clienteEmail }} }</p>
                    </div>
                    <label class="flex items-center gap-2 text-sm">
                      <span class="sr-only">Estado del pedido {{ p.referencia }}</span>
                      <select [ngModel]="p.estado" (ngModelChange)="cambiarEstado(p, $event)" [name]="'e-' + p.referencia"
                              class="border-ink/25 rounded-lg h-10 pr-8 text-sm focus:border-pine focus:ring-pine">
                        @for (e of estados; track e) { <option [value]="e">{{ e }}</option> }
                      </select>
                    </label>
                  </header>
                  <ul class="divide-y divide-stone">
                    @for (l of p.lineas; track $index) {
                      <li class="flex items-center gap-4 px-5 py-3 text-sm">
                        @if (l.imagen) { <img [src]="l.imagen" [alt]="l.nombre" class="w-12 h-14 object-cover bg-stone shrink-0" loading="lazy"> }
                        <div class="min-w-0 flex-1">
                          <p class="uppercase tracking-wide">{{ l.nombre }}</p>
                          <p class="text-xs text-ink-soft">{{ l.color }} · Talla {{ l.talla }} · x{{ l.cantidad }}</p>
                        </div>
                        <p class="whitespace-nowrap">{{ l.precioUnidad * l.cantidad | currency: 'EUR' : 'symbol' : '1.2-2' }}</p>
                      </li>
                    }
                  </ul>
                  <footer class="px-5 py-3 text-sm flex justify-between border-t border-stone">
                    <span class="text-ink-soft">Envío {{ p.envio === 0 ? 'gratis' : (p.envio | currency: 'EUR' : 'symbol' : '1.2-2') }}</span>
                    <span>Total <strong>{{ p.total | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong></span>
                  </footer>
                </article>
              }
            </div>
          }
        }

        <!-- USUARIAS -->
        @if (pestana() === 'usuarias') {
          <form class="flex gap-3 mb-5 max-w-md" (ngSubmit)="buscar()" novalidate>
            <input type="search" name="q" [(ngModel)]="q" placeholder="Buscar por nombre o email" aria-label="Buscar usuarias"
                   class="flex-1 bg-white border-ink/25 rounded-lg h-11 px-4 focus:border-pine focus:ring-pine">
            <button type="submit" class="btn btn-dark px-6 h-11 uppercase tracking-[0.2em] text-xs">Buscar</button>
          </form>
          @if (!cargando()) {
            @if (usuarias().length === 0) {
              <p class="text-ink-soft">No hay cuentas.</p>
            } @else {
              <div class="overflow-x-auto border border-stone rounded-xl bg-white/70">
                <table class="w-full text-sm text-left">
                  <thead class="bg-stone/60 text-[11px] uppercase tracking-[0.15em] text-ink-soft">
                    <tr><th class="px-4 py-3">Nombre</th><th class="px-4 py-3">Email</th><th class="px-4 py-3">Alta</th><th class="px-4 py-3">Pedidos</th><th class="px-4 py-3">Rol</th><th class="px-4 py-3"></th></tr>
                  </thead>
                  <tbody class="divide-y divide-stone">
                    @for (u of usuarias(); track u.id) {
                      <tr>
                        <td class="px-4 py-3 whitespace-nowrap">{{ u.nombre }} {{ u.apellidos }}@if (u.marketing) { <span class="ml-2 text-[10px] uppercase tracking-widest text-pine">ofertas</span> }</td>
                        <td class="px-4 py-3">{{ u.email }}@if (u.telefono) { <span class="block text-xs text-ink-soft">{{ u.telefono }}</span> }</td>
                        <td class="px-4 py-3 whitespace-nowrap">{{ u.creadoEn | date: 'd MMM y' }}</td>
                        <td class="px-4 py-3">{{ u.pedidos }}</td>
                        <td class="px-4 py-3">
                          @if (u.id === auth.usuario()?.id) {
                            <span class="text-xs uppercase tracking-widest">{{ u.rol }} (tú)</span>
                          } @else {
                            <select [ngModel]="u.rol" (ngModelChange)="cambiarRol(u, $event)" [name]="'r-' + u.id" [attr.aria-label]="'Rol de ' + u.email"
                                    class="border-ink/25 rounded-lg h-9 pr-8 text-xs focus:border-pine focus:ring-pine">
                              <option value="CLIENTA">CLIENTA</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          }
                        </td>
                        <td class="px-4 py-3 text-right">
                          @if (u.id !== auth.usuario()?.id) {
                            <button type="button" (click)="eliminar(u)" class="text-xs uppercase tracking-[0.15em] underline underline-offset-4 text-red-700 hover:text-red-900">Eliminar</button>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }
        }
      </div>
    </section>
  `
})
export class Admin implements OnInit {
  auth = inject(AuthService);

  pestanas: { id: Pestana; texto: string }[] = [
    { id: 'resumen', texto: 'Resumen' },
    { id: 'pedidos', texto: 'Pedidos' },
    { id: 'usuarias', texto: 'Usuarias' },
  ];
  estados = ESTADOS_PEDIDO;
  pestana = signal<Pestana>('resumen');
  cargando = signal(false);
  mensaje = signal('');
  error = signal('');

  resumen = signal<ResumenAdmin | null>(null);
  pedidos = signal<PedidoAdmin[]>([]);
  usuarias = signal<UsuarioAdmin[]>([]);
  filtroEstado = '';
  q = '';

  ngOnInit() { this.ir('resumen'); }

  pedidosFiltrados() {
    return this.filtroEstado ? this.pedidos().filter(p => p.estado === this.filtroEstado) : this.pedidos();
  }

  ir(p: Pestana) {
    this.pestana.set(p);
    this.mensaje.set('');
    this.error.set('');
    if (p === 'resumen') this.cargar(async () => this.resumen.set(await this.auth.adminResumen()));
    if (p === 'pedidos') this.cargar(async () => this.pedidos.set(await this.auth.adminPedidos()));
    if (p === 'usuarias') this.buscar();
  }

  buscar() { this.cargar(async () => this.usuarias.set(await this.auth.adminUsuarios(this.q))); }

  private async cargar(fn: () => Promise<void>) {
    this.cargando.set(true);
    this.error.set('');
    try { await fn(); } catch (e) { this.error.set(mensajeError(e, 'No se han podido cargar los datos.')); } finally { this.cargando.set(false); }
  }

  async cambiarEstado(p: PedidoAdmin, estado: string) {
    this.mensaje.set(''); this.error.set('');
    try {
      await this.auth.adminEstado(p.referencia, estado);
      this.pedidos.update(l => l.map(x => x.referencia === p.referencia ? { ...x, estado } : x));
      this.mensaje.set(`Pedido ${p.referencia}: ${estado}.`);
    } catch (e) {
      this.error.set(mensajeError(e));
      this.pedidos.update(l => [...l]);
    }
  }

  async cambiarRol(u: UsuarioAdmin, rol: string) {
    this.mensaje.set(''); this.error.set('');
    try {
      await this.auth.adminRol(u.id, rol);
      this.usuarias.update(l => l.map(x => x.id === u.id ? { ...x, rol } : x));
      this.mensaje.set(`${u.email} ahora es ${rol}.`);
    } catch (e) {
      this.error.set(mensajeError(e));
      this.usuarias.update(l => [...l]);
    }
  }

  async eliminar(u: UsuarioAdmin) {
    if (!confirm(`¿Eliminar la cuenta de ${u.email}? Sus pedidos se conservan sin sus datos. No se puede deshacer.`)) return;
    this.mensaje.set(''); this.error.set('');
    try {
      await this.auth.adminEliminarUsuario(u.id);
      this.usuarias.update(l => l.filter(x => x.id !== u.id));
      this.mensaje.set('Cuenta eliminada.');
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }
}
