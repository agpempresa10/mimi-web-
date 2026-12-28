import { Directive, ElementRef, OnDestroy, OnInit, inject, input } from '@angular/core';

/** Hace que un contenedor con scroll horizontal se mueva solo (vaivén), pausando con ratón/dedo. */
@Directive({
  selector: '[autoPasarela]',
  host: { '(mouseenter)': 'pausa = true', '(mouseleave)': 'pausa = false', '(touchstart)': 'parar()', '(pointerdown)': 'parar()', '(wheel)': 'parar()' }
})
export class AutoPasarela implements OnInit, OnDestroy {
  autoPasarela = input<number, number | string>(1000, { transform: (v) => Number(v) || 1000 });
  pausa = false;
  private parado = false;
  /** Al tocarlo, deja de moverse solo. */
  parar() { this.parado = true; }
  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private reloj?: ReturnType<typeof setInterval>;

  ngOnInit() {
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.el.style.scrollBehavior = 'smooth';
    this.reloj = setInterval(() => {
      if (this.pausa || this.parado) return;
      const el = this.el, hijo = el.firstElementChild as HTMLElement | null;
      if (!hijo) return;
      const paso = hijo.getBoundingClientRect().width + 16;
      const max = el.scrollWidth - el.clientWidth - 2;
      if (el.scrollLeft >= max) el.scrollTo({ left: 0, behavior: 'instant' });
      else el.scrollBy({ left: paso });
    }, this.autoPasarela());
  }
  ngOnDestroy() { if (this.reloj) clearInterval(this.reloj); }
}
