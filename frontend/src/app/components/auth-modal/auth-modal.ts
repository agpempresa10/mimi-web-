import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService, mensajeError } from '../../services/auth.service';

/** Ventana emergente para iniciar sesión, crear cuenta o recuperar la contraseña. */
@Component({
  selector: 'app-auth-modal',
  imports: [FormsModule, RouterLink],
  template: `
    @if (auth.ventana(); as vista) {
      <div class="fixed inset-0 z-[80] grid place-items-center p-4" role="dialog" aria-modal="true" [attr.aria-label]="titulo()">
        <div class="absolute inset-0 bg-ink/55" (click)="auth.cerrar()"></div>

        <div class="relative w-full max-w-md max-h-[92vh] overflow-y-auto bg-paper shadow-2xl rounded-2xl px-6 sm:px-8 py-8">
          <button type="button" (click)="auth.cerrar()" aria-label="Cerrar"
                  class="absolute top-3 right-3 w-10 h-10 grid place-items-center rounded-full hover:bg-stone">
            <span class="material-symbols-outlined" aria-hidden="true">close</span>
          </button>

          <div class="text-center">
            <p class="font-script text-3xl text-pine leading-none">MiMi</p>
            <h2 class="mt-2 text-3xl uppercase">{{ titulo() }}</h2>
            @if (vista === 'recuperar') {
              <p class="mt-2 text-sm text-ink-soft">Escribe tu email y te enviaremos un enlace para elegir una contraseña nueva.</p>
            }
          </div>

          <!-- INICIAR SESIÓN -->
          @if (vista === 'login') {
            <form class="mt-6 space-y-4" (ngSubmit)="entrar()" #f="ngForm" novalidate>
              <label class="block">
                <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Email</span>
                <input #primero type="text" name="email" [(ngModel)]="email" required autocomplete="email" inputmode="email" autocapitalize="none"
                       class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
              </label>
              <label class="block">
                <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Contraseña</span>
                <span class="relative block">
                  <input [type]="ver() ? 'text' : 'password'" name="password" [(ngModel)]="password" required autocomplete="current-password"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 pl-4 pr-20 focus:border-pine focus:ring-pine">
                  <button type="button" (click)="ver.set(!ver())" class="absolute right-3 top-1/2 -translate-y-1/2 text-xs uppercase tracking-widest text-ink-soft hover:text-pine">{{ ver() ? 'Ocultar' : 'Ver' }}</button>
                </span>
              </label>
              <div class="text-right -mt-1">
                <button type="button" (click)="ir('recuperar')" class="text-sm text-ink-soft underline underline-offset-4 hover:text-pine">¿Has olvidado tu contraseña?</button>
              </div>
              @if (error()) { <p class="text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }
              <button type="submit" [disabled]="enviando()" class="btn btn-dark w-full h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">
                {{ enviando() ? 'Entrando…' : 'Iniciar sesión' }}
              </button>
            </form>
            <div class="mt-6 pt-6 border-t border-stone text-center">
              <p class="text-sm text-ink-soft">¿No tengo cuenta?</p>
              <button type="button" (click)="ir('registro')" class="mt-2 btn btn-outline w-full h-12 uppercase tracking-[0.2em] text-xs">Crear cuenta</button>
            </div>
          }

          <!-- CREAR CUENTA -->
          @if (vista === 'registro') {
            <form class="mt-6 space-y-4" (ngSubmit)="crear()" #g="ngForm" novalidate>
              <div class="grid grid-cols-2 gap-3">
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Nombre</span>
                  <input #primero type="text" name="nombre" [(ngModel)]="nombre" required maxlength="80" autocomplete="given-name"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                </label>
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Apellidos</span>
                  <input type="text" name="apellidos" [(ngModel)]="apellidos" maxlength="120" autocomplete="family-name"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                </label>
              </div>
              <label class="block">
                <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Email</span>
                <input type="email" name="email" [(ngModel)]="email" required autocomplete="email" inputmode="email"
                       class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
              </label>
              <label class="block">
                <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Teléfono <span class="normal-case tracking-normal">(opcional)</span></span>
                <input type="tel" name="telefono" [(ngModel)]="telefono" maxlength="30" autocomplete="tel" inputmode="tel"
                       class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
              </label>
              <label class="block">
                <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Contraseña</span>
                <span class="relative block">
                  <input [type]="ver() ? 'text' : 'password'" name="password" [(ngModel)]="password" required minlength="8" maxlength="72" autocomplete="new-password"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 pl-4 pr-20 focus:border-pine focus:ring-pine">
                  <button type="button" (click)="ver.set(!ver())" class="absolute right-3 top-1/2 -translate-y-1/2 text-xs uppercase tracking-widest text-ink-soft hover:text-pine">{{ ver() ? 'Ocultar' : 'Ver' }}</button>
                </span>
                <span class="text-xs text-ink-soft">Mínimo 8 caracteres.</span>
              </label>
              <label class="flex items-start gap-3 text-sm cursor-pointer">
                <input type="checkbox" name="privacidad" [(ngModel)]="privacidad" class="mt-1 text-pine focus:ring-pine rounded">
                <span>He leído y acepto la <a routerLink="/privacidad" (click)="auth.cerrar()" class="underline underline-offset-4 hover:text-pine">política de privacidad</a>.</span>
              </label>
              <label class="flex items-start gap-3 text-sm cursor-pointer">
                <input type="checkbox" name="marketing" [(ngModel)]="marketing" class="mt-1 text-pine focus:ring-pine rounded">
                <span class="text-ink-soft">Quiero recibir novedades y ofertas de MiMi.</span>
              </label>
              @if (error()) { <p class="text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }
              <button type="submit" [disabled]="enviando()" class="btn btn-dark w-full h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">
                {{ enviando() ? 'Creando…' : 'Crear cuenta' }}
              </button>
            </form>
            <div class="mt-6 pt-6 border-t border-stone text-center">
              <p class="text-sm text-ink-soft">¿Ya tienes cuenta?</p>
              <button type="button" (click)="ir('login')" class="mt-2 btn btn-outline w-full h-12 uppercase tracking-[0.2em] text-xs">Iniciar sesión</button>
            </div>
          }

          <!-- RECUPERAR CONTRASEÑA -->
          @if (vista === 'recuperar') {
            @if (aviso()) {
              <p class="mt-6 text-sm bg-blush/60 rounded-lg px-4 py-3" role="status">{{ aviso() }}</p>
            } @else {
              <form class="mt-6 space-y-4" (ngSubmit)="recuperar()" novalidate>
                <label class="block">
                  <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Email</span>
                  <input #primero type="email" name="email" [(ngModel)]="email" required autocomplete="email" inputmode="email"
                         class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
                </label>
                @if (error()) { <p class="text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }
                <button type="submit" [disabled]="enviando()" class="btn btn-dark w-full h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">
                  {{ enviando() ? 'Enviando…' : 'Enviar enlace' }}
                </button>
              </form>
            }
            <div class="mt-6 text-center">
              <button type="button" (click)="ir('login')" class="text-sm text-ink-soft underline underline-offset-4 hover:text-pine">Volver a iniciar sesión</button>
            </div>
          }
        </div>
      </div>
    }
  `,
  host: { '(document:keydown.escape)': 'auth.cerrar()' }
})
export class AuthModal {
  auth = inject(AuthService);

  email = '';
  password = '';
  nombre = '';
  apellidos = '';
  telefono = '';
  privacidad = false;
  marketing = false;

  ver = signal(false);
  enviando = signal(false);
  error = signal('');
  aviso = signal('');

  private primero = viewChild<ElementRef<HTMLInputElement>>('primero');

  constructor() {
    // Bloquea el scroll de fondo y pone el cursor en el primer campo al abrir o cambiar de pantalla
    effect(() => {
      const abierta = this.auth.ventana() !== null;
      if (typeof document !== 'undefined') document.body.style.overflow = abierta ? 'hidden' : '';
    });
    effect(() => { this.primero()?.nativeElement.focus(); });
  }

  titulo() {
    switch (this.auth.ventana()) {
      case 'registro': return 'Crear cuenta';
      case 'recuperar': return 'Recuperar contraseña';
      default: return 'Iniciar sesión';
    }
  }

  ir(vista: 'login' | 'registro' | 'recuperar') {
    this.error.set('');
    this.aviso.set('');
    this.ver.set(false);
    this.auth.ventana.set(vista);
  }

  async entrar() {
    if (!this.email.trim() || !this.password) { this.error.set('Escribe tu email y tu contraseña.'); return; }
    await this.enviar(() => this.auth.login(this.email, this.password));
  }

  async crear() {
    if (!this.nombre.trim()) { this.error.set('Escribe tu nombre.'); return; }
    if (!this.email.trim()) { this.error.set('Escribe tu email.'); return; }
    if (this.password.length < 8) { this.error.set('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (!this.privacidad) { this.error.set('Debes aceptar la política de privacidad.'); return; }
    await this.enviar(() => this.auth.registro({
      nombre: this.nombre, apellidos: this.apellidos, email: this.email, password: this.password,
      telefono: this.telefono, marketing: this.marketing, aceptaPrivacidad: this.privacidad,
    }));
  }

  async recuperar() {
    if (!this.email.trim()) { this.error.set('Escribe tu email.'); return; }
    this.enviando.set(true);
    this.error.set('');
    try {
      this.aviso.set(await this.auth.recuperar(this.email));
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }

  private async enviar(accion: () => Promise<void>) {
    this.enviando.set(true);
    this.error.set('');
    try {
      await accion();
      this.password = '';
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
