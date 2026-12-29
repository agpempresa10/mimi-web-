import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Producto, TiendaService } from '../../services/tienda.service';
import { FavoritosService } from '../../services/favoritos.service';
import { ProductoCard } from '../../components/producto-card/producto-card';
import { AuthService, DireccionCuenta, DireccionForm, PedidoCuenta, mensajeError } from '../../services/auth.service';

type Seccion = 'datos' | 'pedidos' | 'direcciones' | 'seguridad' | 'favoritos';

const DIRECCION_VACIA = (): DireccionForm => ({ nombre: '', direccion: '', cp: '', ciudad: '', provincia: '', telefono: '', principal: false });

/** Zona privada: perfil, pedidos, direcciones y seguridad de la cuenta. */
@Component({
  selector: 'app-cuenta',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe, ProductoCard],
  template: `
    @if (auth.usuario(); as u) {
      <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-6">
        <p class="font-script text-3xl text-pine">Mi cuenta</p>
        <h1 class="text-4xl sm:text-5xl uppercase">Hola, {{ u.nombre }}</h1>
        <p class="mt-2 text-ink-soft break-all">{{ u.email }}</p>

        <div class="mt-8 grid md:grid-cols-[220px_1fr] gap-8 md:gap-12">
          <!-- Menú de la cuenta -->
          <nav aria-label="Mi cuenta" class="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 [scrollbar-width:none]">
            @for (s of secciones; track s.id) {
              <button type="button" (click)="ir(s.id)" [attr.aria-current]="seccion() === s.id ? 'page' : null"
                      class="shrink-0 text-left px-4 py-2.5 text-xs uppercase tracking-[0.2em] border transition rounded-full md:rounded-none"
                      [class]="seccion() === s.id ? 'bg-ink text-white border-ink' : 'border-ink/20 hover:border-ink'">{{ s.texto }}</button>
            }
            @if (auth.esAdmin()) {
              <a routerLink="/admin" class="shrink-0 px-4 py-2.5 text-xs uppercase tracking-[0.2em] bg-pine text-white rounded-full md:rounded-none">Panel de administración</a>
            }
            
            <button type="button" (click)="salir()" class="shrink-0 text-left px-4 py-2.5 text-xs uppercase tracking-[0.2em] text-ink-soft hover:text-pine">Cerrar sesión</button>
          </nav>

          <div class="min-w-0">
            @if (mensaje()) { <p class="mb-5 text-sm bg-blush/60 rounded-lg px-4 py-3" role="status">{{ mensaje() }}</p> }
            @if (error()) { <p class="mb-5 text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }

            <!-- MIS DATOS -->
            @if (seccion() === 'datos') {
              <h2 class="text-2xl uppercase">Mis datos</h2>
              <form class="mt-5 space-y-4 max-w-lg" (ngSubmit)="guardarDatos()" novalidate>
                <div class="grid sm:grid-cols-2 gap-4">
                  <label class="block">
                    <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Nombre</span>
                    <input type="text" name="nombre" [(ngModel)]="datos.nombre" required maxlength="80" autocomplete="given-name"
                           class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                  </label>
                  <label class="block">
                    <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Apellidos</span>
                    <input type="text" name="apellidos" [(ngModel)]="datos.apellidos" maxlength="120" autocomplete="family-name"
                           class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                  </label>
                </div>
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Email</span>
                  <input type="email" [value]="u.email" disabled class="mt-1 w-full bg-stone/60 border-ink/15 rounded-lg h-12 px-4 text-ink-soft">
                </label>
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Teléfono</span>
                  <input type="tel" name="telefono" [(ngModel)]="datos.telefono" maxlength="30" autocomplete="tel" inputmode="tel"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                </label>
                <label class="flex items-start gap-3 text-sm cursor-pointer">
                  <input type="checkbox" name="marketing" [(ngModel)]="datos.marketing" class="mt-1 text-pine focus:ring-pine rounded">
                  <span>Quiero recibir novedades y ofertas de MiMi.</span>
                </label>
                <button type="submit" [disabled]="trabajando()" class="btn btn-dark px-8 h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">Guardar cambios</button>
              </form>
              <p class="mt-6 text-xs text-ink-soft">Cliente desde {{ u.creadoEn | date: 'd MMMM y' }}.</p>
            }

            <!-- MIS PEDIDOS -->
            @if (seccion() === 'pedidos') {
              <h2 class="text-2xl uppercase">Mis pedidos</h2>
              @if (cargando()) {
                <p class="mt-6 text-ink-soft" role="status">Cargando tus pedidos…</p>
              } @else if (pedidos().length === 0) {
                <div class="mt-6 border border-stone bg-white/60 rounded-xl p-8 text-center">
                  <p class="text-ink-soft">Todavía no tienes pedidos.</p>
                  <a routerLink="/tienda" class="btn btn-dark mt-5 px-8 h-12 inline-flex items-center uppercase tracking-[0.2em] text-xs">Ir a la tienda</a>
                </div>
              } @else {
                <div class="mt-6 space-y-5">
                  @for (p of pedidos(); track p.referencia) {
                    <article class="border border-stone bg-white/70 rounded-xl overflow-hidden">
                      <header class="flex flex-wrap items-center justify-between gap-2 px-5 py-4 bg-stone/50">
                        <div>
                          <p class="text-sm tracking-wide font-medium">{{ p.referencia }}</p>
                          <p class="text-xs text-ink-soft">{{ p.fecha | date: 'd MMM y, HH:mm' }}</p>
                        </div>
                        <span class="text-[10px] uppercase tracking-[0.2em] px-3 py-1 rounded-full"
                              [class]="colorEstado(p.estado)">{{ p.estado }}</span>
                      </header>
                      <ul class="divide-y divide-stone">
                        @for (l of p.lineas; track $index) {
                          <li class="flex gap-4 px-5 py-4">
                            @if (l.imagen) { <img [src]="l.imagen" [alt]="l.nombre" class="w-16 h-20 object-cover bg-stone shrink-0" loading="lazy"> }
                            <div class="min-w-0 flex-1">
                              <a [routerLink]="['/producto', l.productoId]" class="text-sm uppercase tracking-wide hover:text-pine">{{ l.nombre }}</a>
                              <p class="text-xs text-ink-soft mt-1">{{ l.color }} · Talla {{ l.talla }} · {{ l.cantidad }} {{ l.cantidad === 1 ? 'unidad' : 'unidades' }}</p>
                            </div>
                            <p class="text-sm whitespace-nowrap">{{ l.precioUnidad * l.cantidad | currency: 'EUR' : 'symbol' : '1.2-2' }}</p>
                          </li>
                        }
                      </ul>
                      <footer class="px-5 py-4 text-sm flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-stone">
                        <span class="text-ink-soft">Envío: {{ p.envio === 0 ? 'gratis' : (p.envio | currency: 'EUR' : 'symbol' : '1.2-2') }}</span>
                        <span>Total <strong>{{ p.total | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong></span>
                      </footer>
                    </article>
                  }
                </div>
              }
            }

            <!-- DIRECCIONES -->
            @if (seccion() === 'direcciones') {
              <div class="flex items-center justify-between gap-4">
                <h2 class="text-2xl uppercase">Mis direcciones</h2>
                @if (editando() === null) {
                  <button type="button" (click)="nuevaDireccion()" class="btn btn-outline px-5 h-10 uppercase tracking-[0.2em] text-[11px]">Añadir</button>
                }
              </div>

              @if (editando() !== null) {
                <form class="mt-5 space-y-4 max-w-lg border border-stone bg-white/70 rounded-xl p-5" (ngSubmit)="guardarDireccion()" novalidate>
                  <h3 class="text-sm uppercase tracking-[0.2em]">{{ editando() === 'nueva' ? 'Nueva dirección' : 'Editar dirección' }}</h3>
                  <label class="block">
                    <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Nombre de quien recibe</span>
                    <input type="text" name="d_nombre" [(ngModel)]="dir.nombre" required maxlength="120" autocomplete="name"
                           class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                  </label>
                  <label class="block">
                    <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Dirección</span>
                    <input type="text" name="d_dir" [(ngModel)]="dir.direccion" required maxlength="200" autocomplete="street-address"
                           class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                  </label>
                  <div class="grid grid-cols-[110px_1fr] gap-3">
                    <label class="block">
                      <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">C. postal</span>
                      <input type="text" name="d_cp" [(ngModel)]="dir.cp" required maxlength="5" inputmode="numeric" autocomplete="postal-code"
                             class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                    </label>
                    <label class="block">
                      <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Ciudad</span>
                      <input type="text" name="d_ciudad" [(ngModel)]="dir.ciudad" required maxlength="80" autocomplete="address-level2"
                             class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                    </label>
                  </div>
                  <label class="block">
                    <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Provincia</span>
                    <input type="text" name="d_prov" [(ngModel)]="dir.provincia" required maxlength="80" autocomplete="address-level1"
                           class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                  </label>
                  <label class="block">
                    <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Teléfono <span class="normal-case tracking-normal">(opcional)</span></span>
                    <input type="tel" name="d_tel" [(ngModel)]="dir.telefono" maxlength="30" inputmode="tel" autocomplete="tel"
                           class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                  </label>
                  <label class="flex items-center gap-3 text-sm cursor-pointer">
                    <input type="checkbox" name="d_princ" [(ngModel)]="dir.principal" class="text-pine focus:ring-pine rounded"> Usar como dirección principal
                  </label>
                  <div class="flex gap-3">
                    <button type="submit" [disabled]="trabajando()" class="btn btn-dark px-8 h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">Guardar</button>
                    <button type="button" (click)="editando.set(null)" class="px-6 h-12 uppercase tracking-[0.2em] text-xs border border-ink/30 hover:border-ink rounded-full">Cancelar</button>
                  </div>
                </form>
              }

              @if (cargando()) {
                <p class="mt-6 text-ink-soft" role="status">Cargando…</p>
              } @else if (direcciones().length === 0 && editando() === null) {
                <p class="mt-6 text-ink-soft">No tienes direcciones guardadas.</p>
              } @else {
                <ul class="mt-6 grid sm:grid-cols-2 gap-4">
                  @for (d of direcciones(); track d.id) {
                    <li class="border border-stone bg-white/70 rounded-xl p-5 text-sm flex flex-col">
                      @if (d.principal) { <span class="self-start mb-2 text-[10px] uppercase tracking-[0.2em] bg-pine text-white rounded-full px-3 py-1">Principal</span> }
                      <p class="font-medium">{{ d.nombre }}</p>
                      <p class="text-ink-soft">{{ d.direccion }}</p>
                      <p class="text-ink-soft">{{ d.cp }} {{ d.ciudad }}, {{ d.provincia }}</p>
                      @if (d.telefono) { <p class="text-ink-soft">{{ d.telefono }}</p> }
                      <div class="mt-4 flex flex-wrap gap-4 text-xs uppercase tracking-[0.15em]">
                        <button type="button" (click)="editarDireccion(d)" class="underline underline-offset-4 hover:text-pine">Editar</button>
                        @if (!d.principal) { <button type="button" (click)="hacerPrincipal(d)" class="underline underline-offset-4 hover:text-pine">Hacer principal</button> }
                        <button type="button" (click)="borrarDireccion(d)" class="underline underline-offset-4 text-red-700 hover:text-red-900">Eliminar</button>
                      </div>
                    </li>
                  }
                </ul>
              }
            }

            <!-- FAVORITOS -->
            @if (seccion() === 'favoritos') {
              <h2 class="text-2xl uppercase">Mis favoritos</h2>
              @if (favoritas().length) {
                <p class="mt-1 text-sm text-ink-soft">{{ favoritas().length }} artículos</p>
                <div class="mt-5 grid grid-cols-2 lg:grid-cols-3 gap-px">
                  @for (p of favoritas(); track p.id) { <app-producto-card [producto]="p" /> }
                </div>
              } @else {
                <p class="mt-4 text-ink-soft">Aún no tienes favoritos. Pulsa el corazón de cualquier prenda para guardarla aquí.</p>
                <a routerLink="/tienda" class="btn btn-dark inline-block mt-5 px-6 py-3 text-xs uppercase tracking-[0.2em]">Ir a la tienda</a>
              }
            }

            <!-- SEGURIDAD -->
            @if (seccion() === 'seguridad') {
              <h2 class="text-2xl uppercase">Cambiar contraseña</h2>
              <form class="mt-5 space-y-4 max-w-lg" (ngSubmit)="cambiarPassword()" novalidate>
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Contraseña actual</span>
                  <input type="password" name="actual" [(ngModel)]="pass.actual" required autocomplete="current-password"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                </label>
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Nueva contraseña</span>
                  <input type="password" name="nueva" [(ngModel)]="pass.nueva" required minlength="8" maxlength="72" autocomplete="new-password"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                  <span class="text-xs text-ink-soft">Mínimo 8 caracteres.</span>
                </label>
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Repite la nueva contraseña</span>
                  <input type="password" name="repetir" [(ngModel)]="pass.repetir" required autocomplete="new-password"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                </label>
                <button type="submit" [disabled]="trabajando()" class="btn btn-dark px-8 h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">Cambiar contraseña</button>
              </form>

              <div class="mt-12 pt-8 border-t border-stone max-w-lg">
                <h2 class="text-2xl uppercase text-red-800">Eliminar mi cuenta</h2>
                <p class="mt-2 text-sm text-ink-soft">Se borrarán tus datos y tus direcciones. Los pedidos ya realizados se conservan sin tus datos personales. No se puede deshacer.</p>
                @if (!confirmarBaja()) {
                  <button type="button" (click)="confirmarBaja.set(true)" class="mt-4 px-6 h-11 uppercase tracking-[0.2em] text-xs border border-red-700 text-red-700 hover:bg-red-700 hover:text-white rounded-full transition">Eliminar mi cuenta</button>
                } @else {
                  <form class="mt-4 space-y-3" (ngSubmit)="darDeBaja()" novalidate>
                    <label class="block">
                      <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Escribe tu contraseña para confirmar</span>
                      <input type="password" name="baja" [(ngModel)]="passBaja" required autocomplete="current-password"
                             class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-red-700 focus:ring-red-700">
                    </label>
                    <div class="flex gap-3">
                      <button type="submit" [disabled]="trabajando()" class="px-6 h-11 uppercase tracking-[0.2em] text-xs bg-red-700 text-white hover:bg-red-800 rounded-full disabled:opacity-60">Sí, eliminar</button>
                      <button type="button" (click)="confirmarBaja.set(false); passBaja = ''" class="px-6 h-11 uppercase tracking-[0.2em] text-xs border border-ink/30 hover:border-ink rounded-full">Cancelar</button>
                    </div>
                  </form>
                }
              </div>
            }
          </div>
        </div>
      </section>
    }
  `
})
export class Cuenta implements OnInit {
  auth = inject(AuthService);
  private tienda = inject(TiendaService);
  private favs = inject(FavoritosService);
  private productos = signal<Producto[]>([]);
  favoritas = computed(() => this.productos().filter(p => this.favs.es(p.id)));

  secciones: { id: Seccion; texto: string }[] = [
    { id: 'datos', texto: 'Mis datos' },
    { id: 'pedidos', texto: 'Mis pedidos' },
    { id: 'direcciones', texto: 'Direcciones' },
    { id: 'seguridad', texto: 'Seguridad' },
    { id: 'favoritos', texto: 'Mis favoritos' },
  ];
  seccion = signal<Seccion>('datos');
  cargando = signal(false);
  trabajando = signal(false);
  mensaje = signal('');
  error = signal('');

  datos = { nombre: '', apellidos: '', telefono: '', marketing: false };
  pass = { actual: '', nueva: '', repetir: '' };
  passBaja = '';
  confirmarBaja = signal(false);

  pedidos = signal<PedidoCuenta[]>([]);
  direcciones = signal<DireccionCuenta[]>([]);
  editando = signal<number | 'nueva' | null>(null);
  dir: DireccionForm = DIRECCION_VACIA();

  ngOnInit() {
    const u = this.auth.usuario();
    if (u) this.datos = { nombre: u.nombre, apellidos: u.apellidos ?? '', telefono: u.telefono ?? '', marketing: u.marketing };
  }

  ir(s: Seccion) {
    this.seccion.set(s);
    this.mensaje.set('');
    this.error.set('');
    this.editando.set(null);
    if (s === 'favoritos' && !this.productos().length) this.tienda.productos().subscribe({ next: p => this.productos.set(p), error: () => {} });
    if (s === 'pedidos') this.cargar(async () => this.pedidos.set(await this.auth.pedidos()));
    if (s === 'direcciones') this.cargar(async () => this.direcciones.set(await this.auth.direcciones()));
  }

  salir() { this.auth.logout(); }

  colorEstado(e: string) {
    switch (e) {
      case 'pagado': case 'entregado': return 'bg-green-100 text-green-800';
      case 'enviado': return 'bg-blue-100 text-blue-800';
      case 'pendiente': return 'bg-amber-100 text-amber-800';
      default: return 'bg-red-100 text-red-800';
    }
  }

  private async cargar(fn: () => Promise<void>) {
    this.cargando.set(true);
    try { await fn(); } catch (e) { this.error.set(mensajeError(e, 'No se han podido cargar los datos.')); } finally { this.cargando.set(false); }
  }

  /** Ejecuta una acción de guardado mostrando el resultado arriba. */
  private async hacer(ok: string, fn: () => Promise<void>): Promise<boolean> {
    this.trabajando.set(true);
    this.mensaje.set('');
    this.error.set('');
    try {
      await fn();
      if (ok) this.mensaje.set(ok);
      return true;
    } catch (e) {
      this.error.set(mensajeError(e));
      return false;
    } finally {
      this.trabajando.set(false);
    }
  }

  async guardarDatos() {
    if (!this.datos.nombre.trim()) { this.error.set('Escribe tu nombre.'); return; }
    await this.hacer('Datos guardados.', () => this.auth.guardarPerfil(this.datos));
  }

  async cambiarPassword() {
    if (!this.pass.actual) { this.error.set('Escribe tu contraseña actual.'); return; }
    if (this.pass.nueva.length < 8) { this.error.set('La nueva contraseña debe tener al menos 8 caracteres.'); return; }
    if (this.pass.nueva !== this.pass.repetir) { this.error.set('Las contraseñas nuevas no coinciden.'); return; }
    const ok = await this.hacer('Contraseña cambiada. Se han cerrado tus sesiones en otros dispositivos.',
      () => this.auth.cambiarPassword(this.pass.actual, this.pass.nueva));
    if (ok) this.pass = { actual: '', nueva: '', repetir: '' };
  }

  async darDeBaja() {
    if (!this.passBaja) { this.error.set('Escribe tu contraseña para confirmar.'); return; }
    await this.hacer('', () => this.auth.darDeBaja(this.passBaja));
  }

  // ----- direcciones -----

  nuevaDireccion() {
    const u = this.auth.usuario();
    this.dir = { ...DIRECCION_VACIA(), nombre: u ? `${u.nombre} ${u.apellidos ?? ''}`.trim() : '', telefono: u?.telefono ?? '', principal: this.direcciones().length === 0 };
    this.editando.set('nueva');
    this.mensaje.set('');
    this.error.set('');
  }

  editarDireccion(d: DireccionCuenta) {
    this.dir = { nombre: d.nombre, direccion: d.direccion, cp: d.cp, ciudad: d.ciudad, provincia: d.provincia, telefono: d.telefono ?? '', principal: d.principal };
    this.editando.set(d.id);
    this.mensaje.set('');
    this.error.set('');
  }

  async guardarDireccion() {
    const d = this.dir;
    if (!d.nombre.trim() || !d.direccion.trim() || !d.ciudad.trim() || !d.provincia.trim()) { this.error.set('Rellena todos los campos obligatorios.'); return; }
    if (!/^\d{5}$/.test(d.cp.trim())) { this.error.set('El código postal debe tener 5 cifras.'); return; }
    const id = this.editando();
    const ok = await this.hacer('Dirección guardada.', async () => {
      if (id === 'nueva') await this.auth.crearDireccion(d); else if (id !== null) await this.auth.editarDireccion(id, d);
      this.direcciones.set(await this.auth.direcciones());
    });
    if (ok) this.editando.set(null);
  }

  async hacerPrincipal(d: DireccionCuenta) {
    await this.hacer('', async () => {
      await this.auth.editarDireccion(d.id, { nombre: d.nombre, direccion: d.direccion, cp: d.cp, ciudad: d.ciudad, provincia: d.provincia, telefono: d.telefono ?? '', principal: true });
      this.direcciones.set(await this.auth.direcciones());
    });
  }

  async borrarDireccion(d: DireccionCuenta) {
    if (!confirm('¿Eliminar esta dirección?')) return;
    await this.hacer('Dirección eliminada.', async () => {
      await this.auth.borrarDireccion(d.id);
      this.direcciones.set(await this.auth.direcciones());
    });
  }
}
