import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, mensajeError } from '../../services/auth.service';

/** Página a la que llega el enlace del email para elegir una contraseña nueva. */
@Component({
  selector: 'app-restablecer',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="max-w-md mx-auto px-5 pt-14 pb-10">
      <div class="text-center">
        <p class="font-script text-3xl text-pine">MiMi</p>
        <h1 class="mt-1 text-4xl uppercase">Nueva contraseña</h1>
      </div>

      @if (hecho()) {
        <p class="mt-8 text-sm bg-blush/60 rounded-lg px-4 py-3 text-center" role="status">{{ hecho() }}</p>
        <div class="mt-6 text-center">
          <button type="button" (click)="auth.abrir('login')" class="btn btn-dark px-8 h-12 uppercase tracking-[0.2em] text-xs">Iniciar sesión</button>
        </div>
      } @else if (!token()) {
        <p class="mt-8 text-center text-ink-soft">Este enlace no es válido. Pide uno nuevo desde «¿Has olvidado tu contraseña?».</p>
        <div class="mt-6 text-center"><a routerLink="/" class="btn btn-outline px-8 h-12 uppercase tracking-[0.2em] text-xs">Ir a la tienda</a></div>
      } @else {
        <form class="mt-8 space-y-4" (ngSubmit)="guardar()" novalidate>
          <label class="block">
            <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Nueva contraseña</span>
            <input type="password" name="password" [(ngModel)]="password" required minlength="8" maxlength="72" autocomplete="new-password"
                   class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
            <span class="text-xs text-ink-soft">Mínimo 8 caracteres.</span>
          </label>
          <label class="block">
            <span class="text-[11px] uppercase tracking-[0.2em] text-ink-soft">Repite la contraseña</span>
            <input type="password" name="repetir" [(ngModel)]="repetir" required autocomplete="new-password"
                   class="mt-1 w-full bg-white border-ink/25 rounded-lg h-12 px-4 focus:border-pine focus:ring-pine">
          </label>
          @if (error()) { <p class="text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3" role="alert">{{ error() }}</p> }
          <button type="submit" [disabled]="enviando()" class="btn btn-dark w-full h-12 uppercase tracking-[0.2em] text-xs disabled:opacity-60">
            {{ enviando() ? 'Guardando…' : 'Guardar contraseña' }}
          </button>
        </form>
      }
    </section>
  `
})
export class Restablecer {
  auth = inject(AuthService);
  /** ?token=... de la URL (withComponentInputBinding). */
  token = input<string | undefined>();

  password = '';
  repetir = '';
  enviando = signal(false);
  error = signal('');
  hecho = signal('');

  async guardar() {
    if (this.password.length < 8) { this.error.set('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (this.password !== this.repetir) { this.error.set('Las contraseñas no coinciden.'); return; }
    this.enviando.set(true);
    this.error.set('');
    try {
      this.hecho.set(await this.auth.restablecer(this.token()!, this.password));
    } catch (e) {
      this.error.set(mensajeError(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
