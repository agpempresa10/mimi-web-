import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Producto, TIENDA_FISICA, TiendaService } from '../../services/tienda.service';
import { enlaceContacto } from '../../services/contacto';
import { ProductoCard } from '../../components/producto-card/producto-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ProductoCard],
  template: `
    <!-- Hero -->
    <section class="relative bg-stone overflow-hidden">
      <div class="max-w-7xl mx-auto px-5 grid md:grid-cols-2 items-center gap-10 min-h-[76vh] py-14">
        <div>
          <p class="font-script text-3xl text-pine">MiMi &amp; MiMi Kids</p>
          <h1 class="mt-3 text-5xl sm:text-6xl lg:text-7xl leading-[1.05]">
            Moda para cada etapa,<br><em class="text-pine">estilo para cada historia</em>
          </h1>
          <p class="mt-6 max-w-md text-ink-soft">Moda de mujer, calzado, bolsos y complementos, y MiMi Kids para los peques desde sus primeros meses hasta los 14 años. Te lo enviamos a casa en 24/48 horas.</p>
          <div class="mt-9 flex flex-wrap gap-4">
            <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="btn btn-dark">Ver novedades</a>
            <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="btn btn-outline">MiMi Kids</a>
          </div>
        </div>
        <div class="relative h-[400px] md:h-[540px] grid place-items-center">
          <div class="absolute w-[340px] h-[340px] md:w-[460px] md:h-[460px] rounded-full border-2 border-pine/30"></div>
          <div class="absolute w-[300px] h-[300px] md:w-[410px] md:h-[410px] rounded-full overflow-hidden shadow-xl bg-white">
            <img src="/img/logo-mimi.webp" alt="MiMi moda y complementos · MiMi Kids, para todas las edades" fetchpriority="high"
                 width="410" height="410" class="w-full h-full object-cover">
          </div>
          @for (f of flores; track $index) {
            <span class="absolute text-pine/60" aria-hidden="true" [style.left]="f.x" [style.top]="f.y" [style.font-size]="f.s">✿</span>
          }
        </div>
      </div>
    </section>

    <!-- Categorías -->
    <section class="max-w-[1600px] mx-auto px-4 lg:px-10 mt-20">
      <p class="font-script text-2xl text-pine text-center">Encuentra lo tuyo</p>
      <h2 class="text-3xl sm:text-4xl text-center mt-1">Compra por categoría</h2>
      <div class="mt-10 grid grid-cols-2 md:grid-cols-3 gap-1">
        @for (c of categorias; track c.nombre) {
          <a routerLink="/tienda" [queryParams]="c.params"
             class="group relative aspect-[4/5] md:aspect-[4/3] overflow-hidden flex items-end p-5"
             [style.background]="'linear-gradient(160deg,' + c.a + ',' + c.b + ')'">
            @if (c.img) {
              <img [src]="c.img" alt="" loading="lazy" decoding="async"
                   class="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
              <span class="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"></span>
            } @else {
              <span aria-hidden="true" class="material-symbols-outlined absolute right-4 top-4 text-white/70 transition-transform group-hover:scale-125" style="font-size:44px">{{ c.icono }}</span>
            }
            <span class="relative font-display text-2xl sm:text-3xl text-white uppercase tracking-wide drop-shadow">{{ c.nombre }}</span>
          </a>
        }
      </div>
    </section>

    <!-- Novedades -->
    <section class="mt-24">
      <div class="max-w-[1600px] mx-auto px-4 lg:px-10 flex items-end justify-between mb-8">
        <h2 class="text-3xl sm:text-4xl uppercase">Novedades para ti</h2>
        <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="text-xs uppercase tracking-[0.2em] underline underline-offset-4 hover:text-pine">Ver todo</a>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4">
        @for (p of novedades(); track p.id) { <app-producto-card [producto]="p" /> }
      </div>
      @if (error()) {
        <p class="text-center text-ink-soft mt-8" role="alert">No se pudo cargar el catálogo. Comprueba tu conexión y recarga la página.</p>
      }
    </section>

    <!-- Ofertas -->
    @if (ofertas().length) {
      <section class="mt-24">
        <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="block bg-ink text-white text-center py-10 px-4">
          <p class="text-[11px] tracking-[0.3em] uppercase text-white/70">Solo por tiempo limitado</p>
          <h2 class="mt-2 text-4xl sm:text-5xl uppercase">Descuentos hasta 20%</h2>
          <p class="mt-4 text-xs tracking-[0.2em] uppercase underline underline-offset-4">Ver ofertas</p>
        </a>
        <div class="grid grid-cols-2 md:grid-cols-4">
          @for (p of ofertas(); track p.id) { <app-producto-card [producto]="p" /> }
        </div>
      </section>
    }

    <!-- Nuestra historia -->
    <section class="max-w-7xl mx-auto px-5 mt-24 grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 md:gap-16 items-center">
      <a routerLink="/sobre-nosotras" class="block relative aspect-[4/5] max-w-sm w-full mx-auto overflow-hidden rounded-[2rem] shadow-xl">
        <img src="/img/escaparate.jpg" alt="Escaparate de la tienda MiMi en la Avenida de la Viñuela" loading="lazy" decoding="async"
             class="absolute inset-0 w-full h-full object-cover">
      </a>
      <div>
        <p class="font-script text-3xl text-pine">El origen de MiMi</p>
        <h2 class="text-3xl sm:text-4xl mt-2">Una historia de moda, ilusión y estilo</h2>
        <p class="mt-5 text-ink-soft max-w-xl leading-relaxed">MiMi nace de una pasión: la moda, los pequeños detalles y la ilusión de hacer sentir especial a cada persona.
          Lo que empezó como un sueño se ha convertido en un espacio donde la moda de mujer y la moda infantil comparten una misma esencia:
          vestir con personalidad, cariño y estilo.</p>
        <a routerLink="/sobre-nosotras" class="btn btn-outline mt-8">Conoce nuestra historia</a>
      </div>
    </section>

    <!-- MiMi Kids -->
    <section class="max-w-7xl mx-auto px-5 mt-24">
      <div class="rounded-3xl overflow-hidden grid md:grid-cols-2" style="background:linear-gradient(135deg,#e7efe0,#f6e6e6)">
        <div class="p-10 md:p-14">
          <p class="font-script text-3xl text-pine">MiMi Kids</p>
          <h2 class="text-3xl sm:text-4xl mt-2">Para los más peques de la casa</h2>
          <p class="mt-4 text-ink-soft max-w-md">Colecciones llenas de encanto para acompañar a los peques desde sus primeros meses hasta los 14 años: ropa, calzado del 19 al 36 y complementos.</p>
          <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="btn btn-dark mt-8">Ver MiMi Kids</a>
        </div>
        <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="group relative min-h-[280px] overflow-hidden" aria-label="Ver MiMi Kids">
          <img src="/img/productos/13.jpg" alt="" loading="lazy" decoding="async"
               class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
        </a>
      </div>
    </section>

    <!-- Valores -->
    <section class="max-w-7xl mx-auto px-5 mt-24 grid sm:grid-cols-3 gap-8 text-center">
      @for (v of valores; track v.titulo) {
        <div>
          <span class="material-symbols-outlined text-pine" style="font-size:40px" aria-hidden="true">{{ v.icono }}</span>
          <h3 class="mt-3 text-xl">{{ v.titulo }}</h3>
          <p class="mt-2 text-sm text-ink-soft max-w-xs mx-auto">{{ v.texto }}</p>
        </div>
      }
    </section>

    <!-- Visítanos -->
    <section class="max-w-7xl mx-auto px-5 mt-24">
      <div class="bg-stone rounded-3xl p-8 sm:p-12 grid md:grid-cols-3 gap-8 items-center">
        <div class="md:col-span-1">
          <p class="font-script text-3xl text-pine">Te esperamos</p>
          <h2 class="text-3xl sm:text-4xl mt-1">Visítanos en la tienda</h2>
        </div>
        <dl class="text-sm space-y-4 md:col-span-1">
          <div class="flex gap-3"><span class="material-symbols-outlined text-pine" aria-hidden="true">location_on</span>
            <div><dt class="sr-only">Dirección</dt><dd>{{ tiendaFisica.direccion }}</dd></div></div>
          <div class="flex gap-3"><span class="material-symbols-outlined text-pine" aria-hidden="true">schedule</span>
            <div><dt class="sr-only">Horario</dt><dd>{{ tiendaFisica.horario }}</dd></div></div>
          <div class="flex gap-3"><span class="material-symbols-outlined text-pine" aria-hidden="true">call</span>
            <div><dt class="sr-only">Teléfono y WhatsApp</dt><dd><a [href]="'tel:+' + tiendaFisica.whatsapp" class="hover:underline">{{ tiendaFisica.telefono }}</a> · también por WhatsApp</dd></div></div>
        </dl>
        <div class="flex flex-col sm:flex-row md:flex-col gap-3 md:col-span-1">
          <a [href]="tiendaFisica.mapa" target="_blank" rel="noopener" class="btn btn-dark">Cómo llegar</a>
          <a [href]="whatsapp" target="_blank" rel="noopener" class="btn btn-outline">Escribir por WhatsApp</a>
        </div>
      </div>
    </section>

    <!-- Instagram -->
    <section class="max-w-3xl mx-auto px-5 mt-24 text-center">
      <p class="font-script text-3xl text-pine">Síguenos</p>
      <h2 class="text-[22px] sm:text-4xl mt-1 break-words">&#64;mimi_modaycomplementos</h2>
      <p class="mt-4 text-ink-soft">Cada semana subimos lo nuevo que llega a la tienda. Pregúntanos por privado tallas y disponibilidad.</p>
      <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener" class="btn btn-outline mt-8">Ir a Instagram</a>
    </section>
  `
})
export class Home implements OnInit {
  private tienda = inject(TiendaService);
  novedades = signal<Producto[]>([]);
  ofertas = signal<Producto[]>([]);
  error = signal(false);

  flores = [
    { x: '8%', y: '14%', s: '34px' }, { x: '82%', y: '10%', s: '26px' },
    { x: '88%', y: '72%', s: '38px' }, { x: '6%', y: '78%', s: '24px' },
  ];

  tiendaFisica = TIENDA_FISICA;
  whatsapp = enlaceContacto();

  categorias = [
    { nombre: 'Ropa', params: { categoria: 'Ropa' }, icono: 'checkroom', a: '#f3cdd8', b: '#d98fa7', img: '/img/productos/25.jpg' },
    { nombre: 'Conjuntos', params: { categoria: 'Ropa', tipo: 'Conjuntos' }, icono: 'apparel', a: '#e6d7ee', b: '#b89cc8', img: '/img/productos/23.jpg' },
    { nombre: 'Abrigos y chaquetas', params: { categoria: 'Ropa', tipo: 'Abrigos y chaquetas' }, icono: 'dry_cleaning', a: '#d9c3b5', b: '#a88470', img: '/img/productos/1.jpg' },
    { nombre: 'Calzado', params: { categoria: 'Calzado' }, icono: 'steps', a: '#ecd9c6', b: '#c9a37d', img: '/img/productos/10.jpg' },
    { nombre: 'Bolsos', params: { categoria: 'Bolsos' }, icono: 'shopping_bag', a: '#e9c2c2', b: '#c07f86', img: '/img/productos/11.jpg' },
    { nombre: 'MiMi Kids', params: { categoria: 'MiMi Kids' }, icono: 'child_care', a: '#d6e2cb', b: '#9cae8a', img: '/img/productos/4.jpg' },
  ];

  valores = [
    { icono: 'local_shipping', titulo: 'Envíos 24/48 h', texto: 'A toda la península por solo 4,95 €. Y 14 días para cambios.' },
    { icono: 'credit_card', titulo: 'Pago 100% seguro', texto: 'Tarjeta, Apple Pay o Google Pay en una pasarela segura.' },
    { icono: 'favorite', titulo: 'Para todas las edades', texto: 'Moda de mujer y MiMi Kids, desde los primeros meses hasta los 14 años.' },
  ];

  ngOnInit() {
    this.tienda.productos().subscribe({
      next: p => {
        this.novedades.set(p.filter(x => x.nuevo && !x.precioAntes).slice(0, 8));
        this.ofertas.set(p.filter(x => x.precioAntes).slice(0, 4));
      },
      error: () => this.error.set(true),
    });
  }
}
