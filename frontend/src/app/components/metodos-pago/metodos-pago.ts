import { Component, input } from '@angular/core';

/** Sellos de los métodos de pago aceptados en la pasarela (Stripe). */
@Component({
  selector: 'app-metodos-pago',
  template: `
    <div class="flex flex-wrap items-center gap-1.5" [class.justify-center]="centrado()" aria-label="Métodos de pago aceptados">
      @for (m of metodos; track m) {
        <span class="h-7 px-2.5 grid place-items-center rounded-md text-[10px] font-semibold tracking-wide"
              [class]="claro() ? 'bg-white/10 text-white border border-white/20' : 'bg-white text-ink border border-ink/15'">{{ m }}</span>
      }
    </div>
    <p class="mt-2 text-[11px] flex items-center gap-1" [class.justify-center]="centrado()"
       [class]="claro() ? 'text-white/85' : 'text-ink-soft'">
      <span class="material-symbols-outlined" style="font-size:14px" aria-hidden="true">lock</span>
      Pago 100% seguro con Stripe
    </p>
  `
})
export class MetodosPago {
  claro = input(false);
  centrado = input(false);
  metodos = ['VISA', 'Mastercard', 'Apple Pay', 'Google Pay', 'Klarna', 'SeQura'];
}
