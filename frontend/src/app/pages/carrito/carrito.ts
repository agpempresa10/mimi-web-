import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { CarritoService, MAX_UNIDADES } from '../../services/carrito.service';
import { INFO_POR_DEFECTO, TiendaService } from '../../services/tienda.service';
import { MetodosPago } from '../../components/metodos-pago/metodos-pago';

@Component({
  selector: 'app-carrito',
  imports: [RouterLink, CurrencyPipe, MetodosPago],
  template: `
    <section class="max-w-5xl mx-auto px-5 pt-12">
      <h1 class="text-4xl sm:text-5xl text-center">Tu bolsa</h1>

      @if (pagoCancelado()) {
        <p class="mt-6 mx-auto max-w-xl text-center text-sm bg-stone rounded-2xl px-5 py-3" role="status">
          Has salido de la pasarela sin pagar. Tu bolsa sigue aquí cuando quieras terminar.
        </p>
      }

      @if (carrito.lineas().length === 0) {
        <div class="text-center py-20">
          <span class="material-symbols-outlined text-ink-soft" style="font-size:56px" aria-hidden="true">shopping_bag</span>
          <p class="mt-3 text-ink-soft">Tu bolsa está vacía.</p>
          <a routerLink="/tienda" class="btn btn-dark mt-6">Ir a la tienda</a>
        </div>
      } @else {
        <div class="mt-10 grid lg:grid-cols-[1fr_340px] gap-10 items-start">
          <ul class="divide-y divide-stone border-y border-stone">
            @for (l of carrito.lineas(); track l.productoId + l.talla + l.color) {
              <li class="flex gap-4 py-5 items-center">
                <a [routerLink]="['/producto', l.productoId]" class="relative w-20 h-28 shrink-0 rounded-xl overflow-hidden"
                   [style.background]="'linear-gradient(160deg,' + l.tonoA + ',' + l.tonoB + ')'" [attr.aria-label]="l.nombre">
                  @if (l.imagen) {
                    <img [src]="l.imagen" alt="" class="absolute inset-0 w-full h-full object-cover" loading="lazy" decoding="async">
                  }
                </a>
                <div class="flex-1 min-w-0 text-sm">
                  <a [routerLink]="['/producto', l.productoId]" class="font-medium hover:underline">{{ l.nombre }}</a>
                  <p class="text-ink-soft mt-1 flex items-center gap-2">
                    <span class="w-3 h-3 rounded-full border border-ink/20 shrink-0" [style.background]="l.colorHex" aria-hidden="true"></span>
                    {{ l.color }} · Talla {{ l.talla }}
                  </p>
                  <p class="text-ink-soft mt-1">{{ l.precio | currency: 'EUR' : 'symbol' : '1.2-2' }} / ud.</p>
                  <div class="mt-3 inline-flex items-center border border-ink/30 rounded-full">
                    <button class="w-9 h-9 rounded-full disabled:opacity-30" (click)="carrito.cambiarCantidad(l, -1)"
                            [disabled]="l.cantidad <= 1" [attr.aria-label]="'Quitar una unidad de ' + l.nombre">−</button>
                    <span class="w-8 text-center" aria-live="polite">{{ l.cantidad }}</span>
                    <button class="w-9 h-9 rounded-full disabled:opacity-30" (click)="carrito.cambiarCantidad(l, 1)"
                            [disabled]="!carrito.puedeSumar(l)" [attr.aria-label]="'Añadir una unidad de ' + l.nombre">+</button>
                  </div>
                  @if (l.stock !== undefined && carrito.unidadesDe(l.productoId, l.color, l.talla) >= l.stock) {
                    <p class="mt-2 text-xs text-ink-soft">Solo {{ l.stock === 1 ? 'queda 1 unidad' : 'quedan ' + l.stock + ' unidades' }}</p>
                  }
                </div>
                <div class="text-right text-sm">
                  <p class="font-medium">{{ l.precio * l.cantidad | currency: 'EUR' : 'symbol' : '1.2-2' }}</p>
                  <button class="mt-3 text-xs text-ink-soft underline hover:text-clay" (click)="carrito.quitar(l)">Quitar</button>
                </div>
              </li>
            }
          </ul>

          <aside class="bg-white/70 border border-stone rounded-3xl p-6 lg:sticky lg:top-28">
            <h2 class="text-xl">Resumen</h2>
            <dl class="mt-4 text-sm">
              <div class="flex justify-between text-ink-soft"><dt>Subtotal</dt><dd>{{ carrito.total() | currency: 'EUR' : 'symbol' : '1.2-2' }}</dd></div>
              <div class="flex justify-between text-ink-soft mt-1">
                <dt>Envío 24/48 h (península)</dt>
                <dd>@if (envio() === 0) { <span class="text-pine">Gratis</span> } @else { {{ envio() | currency: 'EUR' : 'symbol' : '1.2-2' }} }</dd>
              </div>
              <div class="flex justify-between text-lg mt-3 pt-3 border-t border-stone text-ink"><dt>Total</dt><dd>{{ carrito.total() + envio() | currency: 'EUR' : 'symbol' : '1.2-2' }}</dd></div>
            </dl>
            <p class="text-xs text-ink-soft mt-1">IVA incluido</p>

            @if (faltaParaGratis() > 0) {
              <p class="mt-4 text-xs bg-stone rounded-xl px-3 py-2">
                Te faltan <strong>{{ faltaParaGratis() | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong> para el envío gratis.
              </p>
            }

            <button class="btn btn-dark w-full mt-6 disabled:opacity-60 disabled:cursor-wait" (click)="pagar()" [disabled]="pagando()">
              @if (pagando()) {
                <span class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" aria-hidden="true"></span>
                Conectando con el pago…
              } @else {
                <span class="material-symbols-outlined" style="font-size:18px" aria-hidden="true">lock</span>
                Pagar de forma segura
              }
            </button>
            @if (error()) {
              <p class="mt-3 text-sm text-clay" role="alert">{{ error() }}</p>
            }

            <div class="mt-5"><app-metodos-pago /></div>
            <p class="mt-4 text-[11px] leading-relaxed text-ink-soft">
              Pagarás en la pasarela segura de Stripe, donde indicarás tu dirección de envío.
              Al continuar aceptas las <a routerLink="/condiciones-de-venta" class="underline">condiciones de venta</a>
              y la <a routerLink="/privacidad" class="underline">política de privacidad</a>.
            </p>
            @if (info().pagoDemo) {
              <p class="mt-4 text-[11px] leading-relaxed bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2">
                <strong>Modo demo:</strong> la pasarela aún no tiene clave de Stripe, así que el pago se simula y no se cobra nada.
              </p>
            }
            <button class="mt-5 w-full text-xs uppercase tracking-widest text-ink-soft hover:text-clay" (click)="carrito.vaciar()">Vaciar bolsa</button>
          </aside>
        </div>
      }
    </section>
  `
})
export class Carrito {
  carrito = inject(CarritoService);
  private tienda = inject(TiendaService);
  private route = inject(ActivatedRoute);

  readonly max = MAX_UNIDADES;
  info = toSignal(this.tienda.info().pipe(catchError(() => of(INFO_POR_DEFECTO))), { initialValue: INFO_POR_DEFECTO });
  pagoCancelado = toSignal(this.route.queryParamMap.pipe(map(q => q.get('pago') === 'cancelado')), { initialValue: false });
  pagando = signal(false);
  error = signal<string | null>(null);

  envio = computed(() => {
    const { costeEnvio, envioGratisDesde } = this.info();
    return envioGratisDesde > 0 && this.carrito.total() >= envioGratisDesde ? 0 : costeEnvio;
  });
  faltaParaGratis = computed(() => {
    const desde = this.info().envioGratisDesde;
    return desde > 0 ? Math.max(0, desde - this.carrito.total()) : 0;
  });

  pagar() {
    if (this.pagando()) return;
    this.error.set(null);
    this.pagando.set(true);
    const lineas = this.carrito.lineas().map(l => ({
      productoId: l.productoId, talla: l.talla, color: l.color, cantidad: l.cantidad,
    }));
    this.tienda.checkout(lineas).subscribe({
      next: ({ url }) => window.location.assign(url),
      error: (e: HttpErrorResponse) => {
        this.pagando.set(false);
        this.error.set(e.error?.error
          ?? 'No hemos podido iniciar el pago. Revisa tu conexión e inténtalo de nuevo.');
      },
    });
  }
}
