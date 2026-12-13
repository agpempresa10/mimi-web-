import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { EstadoPago, TiendaService } from '../../services/tienda.service';
import { CarritoService } from '../../services/carrito.service';
import { enlaceContacto } from '../../services/contacto';

/** Página a la que vuelve el cliente desde la pasarela de pago. */
@Component({
  selector: 'app-pedido-confirmado',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <section class="max-w-xl mx-auto px-5 pt-16 text-center">
      @switch (vista()) {
        @case ('cargando') {
          <div class="py-16" role="status">
            <span class="inline-block w-10 h-10 border-4 border-pine/20 border-t-pine rounded-full animate-spin" aria-hidden="true"></span>
            <p class="mt-4 text-ink-soft">Comprobando tu pago…</p>
          </div>
        }
        @case ('pagado') {
          <div class="w-20 h-20 mx-auto rounded-full bg-pine text-white grid place-items-center">
            <span class="material-symbols-outlined" style="font-size:44px" aria-hidden="true">check</span>
          </div>
          <p class="font-script text-3xl text-pine mt-6">¡Gracias por tu compra!</p>
          <h1 class="text-4xl sm:text-5xl mt-2">Pedido confirmado</h1>
          @if (estado(); as e) {
            <p class="mt-6 text-ink-soft">
              Tu número de pedido es <strong class="text-ink tracking-wide">{{ e.referencia }}</strong>.
              @if (e.total !== null) { Importe pagado: <strong class="text-ink">{{ e.total | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong>. }
            </p>
            @if (e.email) {
              <p class="mt-2 text-ink-soft">Te hemos enviado el recibo a <strong class="text-ink">{{ e.email }}</strong>.</p>
            }
            @if (e.demo) {
              <p class="mt-6 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2">
                Pedido de prueba en modo demo: no se ha cobrado nada.
              </p>
            }
          }
          <p class="mt-6 text-sm text-ink-soft">Preparamos tu paquete y te llegará en 24/48 h laborables (península).
            Si tienes cualquier duda, escríbenos por WhatsApp indicando tu número de pedido.</p>
          <div class="mt-10 flex flex-wrap justify-center gap-4">
            <a routerLink="/tienda" class="btn btn-dark">Seguir comprando</a>
            <a [href]="whatsapp" target="_blank" rel="noopener" class="btn btn-outline">WhatsApp</a>
          </div>
        }
        @case ('pendiente') {
          <span class="material-symbols-outlined text-pine" style="font-size:56px" aria-hidden="true">hourglass_top</span>
          <h1 class="text-4xl mt-4">Estamos confirmando tu pago</h1>
          <p class="mt-4 text-ink-soft">Algunos métodos de pago tardan un poco en confirmarse. Te avisaremos por email en cuanto se complete.
            @if (estado(); as e) { Tu número de pedido es <strong class="text-ink">{{ e.referencia }}</strong>. }</p>
          <a routerLink="/" class="btn btn-dark mt-10">Volver al inicio</a>
        }
        @default {
          <span class="material-symbols-outlined text-ink-soft" style="font-size:56px" aria-hidden="true">error</span>
          <h1 class="text-4xl mt-4">No encontramos este pago</h1>
          <p class="mt-4 text-ink-soft">Si has pagado y ves este mensaje, no te preocupes: recibirás el recibo por email.
            Si no, puedes volver a tu carrito e intentarlo de nuevo.</p>
          <a routerLink="/carrito" class="btn btn-dark mt-10">Volver a la bolsa</a>
        }
      }
    </section>
  `
})
export class PedidoConfirmado implements OnInit {
  private route = inject(ActivatedRoute);
  private tienda = inject(TiendaService);
  private carrito = inject(CarritoService);

  whatsapp = enlaceContacto('Hola, tengo una consulta sobre mi pedido');
  vista = signal<'cargando' | 'pagado' | 'pendiente' | 'error'>('cargando');
  estado = signal<EstadoPago | null>(null);

  ngOnInit() {
    const id = this.route.snapshot.queryParamMap.get('session_id');
    if (!id) {
      this.vista.set('error');
      return;
    }
    this.tienda.estadoPago(id).subscribe({
      next: e => {
        this.estado.set(e);
        if (e.estado === 'pagado' || e.estado === 'pendiente') {
          this.carrito.vaciar();
          this.vista.set(e.estado);
        } else {
          this.vista.set('error');
        }
      },
      error: () => this.vista.set('error'),
    });
  }
}
