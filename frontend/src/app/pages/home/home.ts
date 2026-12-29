import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Producto, TIENDA_FISICA, TiendaService, descuento } from '../../services/tienda.service';
import { enlaceContacto } from '../../services/contacto';
import { CarritoService } from '../../services/carrito.service';
import { AutoPasarela } from '../../components/carrusel-productos/auto-pasarela';
import { CarruselProductos } from '../../components/carrusel-productos/carrusel-productos';
import { Estrellas } from '../../components/estrellas/estrellas';
import { OpinionDetalle } from '../../components/opinion-detalle/opinion-detalle';
import { environment } from '../../../environments/environment';
import { EJEMPLOS } from '../../services/opiniones-ejemplo';
import { PortadaService } from '../../services/portada.service';
import { Opinion, OpinionesService } from '../../services/opiniones.service';




@Component({
  selector: 'app-home',
  imports: [RouterLink, CurrencyPipe, CarruselProductos, AutoPasarela, Estrellas, OpinionDetalle],
  template: `
    <!-- 1. Portada a dos fotos -->
    <section class="relative grid" [class]="portada.modo() === 'dos' ? 'md:grid-cols-2' : ''">
      @for (h of hero; track h.pos; let i = $index) {
        <div class="relative h-[70vh] md:h-[80vh] overflow-hidden bg-stone" [class]="i === 1 ? (portada.modo() === 'dos' ? 'hidden md:block' : 'hidden') : ''">
          <img [src]="portada.url(i + 1)" [alt]="h.alt" class="w-full h-full object-cover" [style.object-position]="h.pos">
        </div>
      }
      <!-- degradado para que se lea el texto -->
      <div class="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
      <div class="absolute inset-x-0 bottom-10 sm:bottom-14 flex flex-col items-center gap-5 px-4 text-center">
        <p class="font-script text-5xl sm:text-6xl text-white [text-shadow:0_2px_12px_rgba(0,0,0,.55)]">Moda para todas las tallas</p>
        <a routerLink="/tienda"
           class="group inline-flex items-center gap-3 rounded-full bg-blush hover:bg-white text-wine px-8 py-3 text-sm sm:text-base uppercase tracking-[0.2em] font-medium hover:gap-5 transition-all outline-none">
          Descubrir
          <svg viewBox="0 0 24 24" class="w-5 h-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 12h15M13 6l6 6-6 6"/>
          </svg>
        </a>
      </div>
    </section>

    <!-- 2. Novedades -->
    <section class="pt-8">
      <h2 class="text-center text-3xl sm:text-4xl uppercase">Novedades</h2>
      <p class="text-center mt-2 text-[10px] tracking-[0.3em] uppercase text-ink-soft">Recién llegado a la tienda</p>
      <app-carrusel-productos class="block mt-6" [productos]="novedades()" />
      <div class="relative z-10 text-center -mt-5">
        <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="group inline-flex items-center gap-3 rounded-full bg-blush text-wine px-8 py-3 text-[11px] tracking-[0.25em] uppercase font-medium shadow-lg shadow-wine/20 hover:bg-white hover:gap-4 transition-all">Ver todas las novedades<svg viewBox="0 0 24 24" class="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>
      </div>
      @if (error()) {
        <p class="text-center text-ink-soft mt-8">No se pudo cargar el catálogo. ¿Está arrancado el backend (puerto 8090)?</p>
      }
    </section>

    <!-- 3. Ofertas -->
    @if (ofertas().length) {
      <section class="pt-12">
        <h2 class="text-center text-3xl sm:text-4xl uppercase">Descuentos hasta {{ tienda.descuentoMax() }}%</h2>
        <app-carrusel-productos class="block mt-6" [productos]="ofertas()" />
        <div class="relative z-10 text-center -mt-5">
          <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="group inline-flex items-center gap-3 rounded-full bg-blush text-wine px-8 py-3 text-[11px] tracking-[0.25em] uppercase font-medium shadow-lg shadow-wine/20 hover:bg-white hover:gap-4 transition-all">Ver la selección con descuento<svg viewBox="0 0 24 24" class="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>
        </div>
      </section>
    }

    <!-- 4. Ventajas -->
    <section class="mt-14 md:mt-16 border-y border-stone">
      <div class="max-w-6xl mx-auto px-5 py-10 md:py-12 grid sm:grid-cols-3 gap-8 text-center">
        @for (v of ventajas; track v.titulo) {
          <div class="flex flex-col items-center text-center">
            <h3 class="text-2xl sm:text-3xl uppercase leading-tight">{{ v.titulo }}</h3>
            <a routerLink="/envios-y-devoluciones" class="mt-3 inline-block text-sm text-ink-soft underline underline-offset-4 hover:text-pine">{{ v.texto }}</a>
            @if (v.titulo === 'Pago seguro') {
              <div class="mt-5 flex flex-wrap items-end justify-center gap-x-6 gap-y-4" aria-label="Formas de pago: tarjeta Visa, Klarna y SeQura">
                <span class="flex flex-col items-center gap-1.5">
                  <span class="h-9 flex items-center"><img src="/img/pagos/visa.png" alt="Visa" class="h-8 w-auto" width="48" height="32" loading="lazy"></span>
                  <span class="text-[10px] uppercase tracking-[0.25em] text-ink-soft pl-[0.25em]">Tarjeta</span>
                </span>
                <span class="flex flex-col items-center gap-1.5">
                  <span class="h-9 flex items-center"><img src="/img/pagos/klarna.png" alt="Klarna" class="h-9 w-auto rounded-lg" width="36" height="36" loading="lazy"></span>
                  <span class="text-[10px] uppercase tracking-[0.25em] text-ink-soft pl-[0.25em]">Klarna</span>
                </span>
                <span class="flex flex-col items-center gap-1.5">
                  <span class="h-9 flex items-center"><img src="/img/pagos/sequra.png" alt="SeQura" class="h-6 w-auto" width="105" height="24" loading="lazy"></span>
                  <span class="text-[10px] uppercase tracking-[0.25em] text-ink-soft pl-[0.25em]">SeQura</span>
                </span>
              </div>
            }
          </div>
        }
      </div>
    </section>

    <!-- 6. Clientas MiMi -->
    <section id="opiniones" class="pt-14 md:pt-16 scroll-mt-20">
      <h2 class="text-center text-5xl sm:text-7xl uppercase">Clientas MiMi</h2>
      <p class="text-center mt-4 text-[11px] tracking-[0.35em] uppercase text-pine">Inspírate con sus looks</p>
      <div autoPasarela class="mt-12 flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 lg:px-10 pb-4 [scrollbar-width:thin]">
        @if (opiniones().length) {
          @for (o of opiniones(); track o.id) {
            <article class="snap-start shrink-0 w-[70vw] sm:w-[40vw] lg:w-[20vw] group bg-white border border-stone rounded-xl overflow-hidden flex flex-col">
              <button type="button" (click)="verOpinion.set(o)" [attr.aria-label]="'Ver la opinión de ' + o.nombre" class="block w-full aspect-[4/5] overflow-hidden bg-stone">
                <img [src]="opSrv.fotosDe(o)[0]" [alt]="o.producto" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
              </button>
              <div class="p-4 flex flex-col flex-1">
                <div class="flex items-center gap-2.5">
                  <span class="w-8 h-8 rounded-full bg-blush text-wine grid place-items-center text-sm font-medium" aria-hidden="true">{{ o.nombre.charAt(0).toUpperCase() }}</span>
                  <span class="text-sm font-medium">{{ o.nombre }}</span>
                </div>
                <div class="mt-3"><app-estrellas [valor]="o.estrellas" /></div>
                <p class="mt-2 text-sm text-ink-soft line-clamp-2">{{ o.texto }}</p>
                <p class="mt-3 text-[11px] tracking-[0.2em] uppercase">{{ o.producto }}</p>
                <button type="button" (click)="verOpinion.set(o)" class="mt-3 self-start text-[11px] uppercase tracking-[0.2em] underline underline-offset-4 hover:text-wine">Ver más</button>
              </div>
            </article>
          }
        } @else {
          @for (p of chicas(); track p.id) {
            <a [routerLink]="['/producto', p.id]" class="snap-start shrink-0 w-[70vw] sm:w-[40vw] lg:w-[20vw] group">
              <div class="aspect-[3/4] overflow-hidden bg-stone">
                <img [src]="p.imagen" [alt]="p.nombre" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
              </div>
              <p class="mt-4 text-[12px] tracking-[0.2em] uppercase">{{ p.nombre }}</p>
              <p class="mt-1 text-sm">
                @if (p.precioAntes) { <span class="line-through text-ink-soft mr-2">{{ p.precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</span> }
                {{ p.precio | currency: 'EUR' : 'symbol' : '1.2-2' }}
              </p>
            </a>
          }
        }
      </div>
      <div class="mt-8 flex flex-col items-center gap-3 text-center">
        <p class="font-display text-xl sm:text-2xl text-wine">¿Te has comprado algo en MiMi?</p>
        <a routerLink="/opinion"
           class="inline-flex items-center gap-1.5 text-wine text-[11px] uppercase tracking-[0.18em] underline-offset-4 hover:underline outline-none focus-visible:underline">
          Haz clic aquí para subir <span aria-hidden="true">→</span>
        </a>
      </div>
      @if (verOpinion(); as o) { <app-opinion-detalle [opinion]="o" (cerrar)="verOpinion.set(null)" /> }
    </section>

    <!-- 8. Sobre nosotras -->
    <section id="sobre" class="pt-14 md:pt-16 overflow-hidden">
      <div class="max-w-[1400px] mx-auto px-5 lg:px-10 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div class="relative">
          <h2 class="relative z-10 font-display uppercase leading-[0.9] text-[13vw] lg:text-[6.2vw] tracking-tight">
            Sobre<br><span class="inline-block pl-[8%]">nosotras</span>
          </h2>
          <div class="-mt-[6vw] lg:-mt-[3vw] ml-auto w-[78%] aspect-[4/5] overflow-hidden bg-stone">
            <img [src]="portada.url(3)" alt="Interior de la tienda MiMi" class="w-full h-full object-cover">
          </div>
        </div>
        <div class="max-w-lg relative z-20 bg-paper">
          <h3 class="font-script text-6xl text-pine">MiMi</h3>
          <p class="mt-2 text-[11px] tracking-[0.3em] uppercase">Moda y complementos · MiMi Kids</p>
          <div class="w-10 h-px bg-ink my-6"></div>
          <p class="text-ink-soft leading-relaxed">MiMi nace de una pasión: la moda, los pequeños detalles y la ilusión de hacer sentir especial a cada persona.</p>
          <p class="mt-4 text-ink-soft leading-relaxed">Lo que empezó como un sueño se ha convertido en un espacio donde la moda de mujer y la moda infantil comparten una misma esencia: vestir con personalidad, cariño y estilo.</p>
          <p class="mt-8 font-script text-3xl text-pine -rotate-2">Viste como eres, siéntete bonita.</p>
          <p class="mt-8 font-display italic text-xl">Con cariño, el equipo de MiMi</p>
          <a routerLink="/sobre-nosotras" class="mt-8 inline-block border border-ink px-10 py-3.5 text-xs tracking-[0.25em] uppercase hover:bg-ink hover:text-white transition">Conoce nuestra historia</a>
        </div>
      </div>
    </section>

    <!-- 9. Visítanos -->
    <section class="max-w-7xl mx-auto px-5 mt-14 md:mt-16">
      <div class="bg-stone p-8 sm:p-12 grid md:grid-cols-3 gap-8 items-center">
        <div>
          <p class="font-script text-3xl text-pine">Te esperamos</p>
          <h2 class="text-3xl sm:text-4xl mt-1 uppercase">Visítanos en la tienda</h2>
        </div>
        <dl class="text-sm space-y-4">
          <div class="flex gap-3"><span class="material-symbols-outlined text-pine" aria-hidden="true">location_on</span>
            <div><dt class="sr-only">Dirección</dt><dd>{{ tiendaFisica.direccion }}</dd></div></div>
          <div class="flex gap-3"><span class="material-symbols-outlined text-pine" aria-hidden="true">schedule</span>
            <div><dt class="sr-only">Horario</dt><dd>{{ tiendaFisica.horario }}</dd></div></div>
          <div class="flex gap-3"><span class="material-symbols-outlined text-pine" aria-hidden="true">call</span>
            <div><dt class="sr-only">Teléfono y WhatsApp</dt><dd><a [href]="'tel:+' + tiendaFisica.whatsapp" class="hover:underline">{{ tiendaFisica.telefono }}</a> · también por WhatsApp</dd></div></div>
        </dl>
        <div class="flex flex-col sm:flex-row md:flex-col gap-3">
          <a [href]="tiendaFisica.mapa" target="_blank" rel="noopener" class="btn btn-dark">Cómo llegar</a>
          <a [href]="whatsapp" target="_blank" rel="noopener" class="btn btn-outline">Escribir por WhatsApp</a>
        </div>
      </div>
    </section>

    <!-- 7. Nuestras colecciones -->
    <section class="pt-14 md:pt-16">
      <h2 class="text-center text-4xl sm:text-5xl uppercase">Nuestras colecciones</h2>
      <div class="mt-10 grid grid-cols-2 md:grid-cols-3">
        @for (c of categorias; track c.nombre; let i = $index) {
          <a routerLink="/tienda" [queryParams]="c.params"
             class="group relative aspect-[3/4] md:aspect-[4/5] overflow-hidden bg-stone grid place-items-center">
            <img [src]="portada.url(4 + i)" [alt]="c.nombre" loading="lazy" class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
            <span class="relative max-w-[calc(100%-1.5rem)] text-center leading-snug bg-[#8a6670]/90 text-white px-4 py-2.5 text-xs sm:text-sm md:text-base uppercase tracking-[0.12em] sm:tracking-[0.15em]">{{ c.nombre }}</span>
          </a>
        }
      </div>
    </section>

    <!-- Síguenos: banda rosa -->
    <section class="bg-blush mt-16 -mb-24">
      <div class="max-w-6xl mx-auto px-6 py-12 sm:py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
        <div class="text-center md:text-left">
          <p class="font-script text-5xl text-pine-dark">Síguenos</p>
          <p class="mt-2 text-sm text-ink-soft">Lo nuevo de la tienda, antes que nadie</p>
        </div>
        <div class="flex flex-col items-start gap-4 w-fit mx-auto md:mx-0">
          <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener"
             class="inline-flex items-center gap-3 font-display uppercase tracking-wide text-xl sm:text-2xl hover:text-pine outline-none focus-visible:underline">
            <svg viewBox="0 0 24 24" class="w-7 h-7 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/>
            </svg>
            &#64;mimi_modaycomplementos
          </a>
          <span class="inline-flex items-center gap-3 font-display uppercase tracking-wide text-xl sm:text-2xl">
            <svg viewBox="0 0 24 24" class="w-7 h-7 shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M16.6 3c.4 2.1 1.7 3.6 3.9 3.8v3.1c-1.5.1-2.8-.4-3.9-1.1v6.4c0 3.5-2.6 5.8-5.8 5.8-3.4 0-5.8-2.6-5.8-5.7 0-3.4 2.9-6 6.6-5.6v3.2c-.4-.1-.7-.2-1-.2-1.4 0-2.5 1.1-2.5 2.6 0 1.4 1.1 2.5 2.5 2.5 1.6 0 2.6-1 2.6-2.9V3h3.4z"/>
            </svg>
            &#64;mimimoda.oficial
          </span>
        </div>
      </div>
    </section>
  `
})
export class Home implements OnInit {
  tienda = inject(TiendaService);
  private carrito = inject(CarritoService);
  private todos = signal<Producto[]>([]);
  opSrv = inject(OpinionesService);
  portada = inject(PortadaService);
  opiniones = signal<Opinion[]>([]);
  verOpinion = signal<Opinion | null>(null);
  error = signal(false);

  hero = [
    { img: '/img/productos/23.jpg', alt: 'Conjunto blusa de cuadros y pantalón marino', pos: 'center top' },
    { img: '/img/productos/25.jpg', alt: 'Conjunto top naranja y pantalón de palmeras', pos: '70% top' },
  ];
  cierre = [
    { img: '/img/productos/1.jpg', alt: 'Chaqueta corazón bordado' },
    { img: '/img/productos/24.jpg', alt: 'Conjunto vichy azul' },
  ];
  ventajas = [
    { titulo: 'Envíos 24/48 h', texto: 'A península por 4,95 €' },
    { titulo: 'Cambios y devoluciones sencillos', texto: '14 días para cambios' },
    { titulo: 'Pago seguro', texto: 'Tarjeta, Apple Pay o Google Pay' },
  ];
  categorias = [
    { nombre: 'Ropa', params: { categoria: 'Ropa' }, img: '/img/productos/25.jpg' },
    { nombre: 'Conjuntos', params: { categoria: 'Ropa', tipo: 'Conjuntos' }, img: '/img/productos/22.jpg' },
    { nombre: 'Abrigos y chaquetas', params: { categoria: 'Ropa', tipo: 'Abrigos y chaquetas' }, img: '/img/productos/1.jpg' },
    { nombre: 'Calzado', params: { categoria: 'Calzado' }, img: '/img/productos/16.jpg' },
    { nombre: 'Bolsos', params: { categoria: 'Bolsos' }, img: '/img/productos/11.jpg' },
    { nombre: 'MiMi Kids', params: { categoria: 'MiMi Kids' }, img: '/img/productos/4.jpg' },
  ];
  tiendaFisica = TIENDA_FISICA;
  whatsapp = enlaceContacto();

  novedades = computed(() => this.todos().filter(p => p.nuevo && !p.precioAntes && p.tipo !== 'Conjuntos' && p.categoria !== 'Conjuntos').slice(0, 8));
  ofertas = computed(() => this.todos().filter(p => !!p.precioAntes).sort((a, b) => descuento(b) - descuento(a)).slice(0, 8));
  outfits = computed(() => this.todos().filter(p => p.tipo === 'Conjuntos' || p.categoria === 'Conjuntos').slice(0, 4));
  chicas = computed(() => {
    const ids = [24, 2, 25, 6, 23, 5, 1, 22];
    return ids.map(id => this.todos().find(p => p.id === id)).filter((p): p is Producto => !!p && !!p.imagen);
  });

  talla = signal<Record<number, string>>({});
  anadido = signal<number | null>(null);

  ngOnInit() {
    this.opSrv.publicas().then(l => this.opiniones.set(l.length || !environment.opinionesEjemplo ? l.filter(o => o.fotos.length) : EJEMPLOS)).catch(() => { if (environment.opinionesEjemplo) this.opiniones.set(EJEMPLOS); });
    this.tienda.productos().subscribe({
      next: p => this.todos.set(p),
      error: () => this.error.set(true),
    });
  }

  elegir(id: number, t: string) {
    this.talla.update(m => ({ ...m, [id]: t }));
  }

  anadirOutfit(p: Producto) {
    const t = this.talla()[p.id];
    if (!t) return;
    const c = p.colores[0];
    this.carrito.anadir({
      productoId: p.id, nombre: p.nombre, precio: p.precio, talla: t,
      color: c?.nombre ?? '', colorHex: c?.hex ?? '#ccc', tonoA: p.tonoA, tonoB: p.tonoB,
    });
    this.anadido.set(p.id);
    setTimeout(() => this.anadido.set(null), 1500);
  }
}
