import { Component, input } from '@angular/core';

/** Estrellas de solo lectura (1 a 5). */
@Component({
  selector: 'app-estrellas',
  template: `
    <span class="inline-flex gap-0.5 text-wine" role="img" [attr.aria-label]="valor() + ' de 5 estrellas'">
      @for (i of [1, 2, 3, 4, 5]; track i) {
        <svg viewBox="0 0 24 24" [class]="tam()" aria-hidden="true" [attr.fill]="i <= valor() ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
          <path d="M12 2.8l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.7l-5.8 3.1 1.1-6.5L2.6 9.7l6.5-.9z"/>
        </svg>
      }
    </span>
  `
})
export class Estrellas {
  valor = input.required<number>();
  tam = input('w-4 h-4');
}
