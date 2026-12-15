import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { Producto, TIENDA_FISICA, TiendaService, descuento } from '../../services/tienda.service';
import { enlaceContacto } from '../../services/contacto';
import { CarritoService } from '../../services/carrito.service';
import { ProductoCard } from '../../components/producto-card/producto-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CurrencyPipe, ProductoCard],
  template: `
    <!-- 1. Portada a dos fotos -->
    <section class="relative grid md:grid-cols-2">
      @for (h of hero; track h.img) {
        <div class="relative h-[70vh] md:h-[80vh] overflow-hidden bg-stone">
          <img [src]="h.img" [alt]="h.alt" class="w-full h-full object-cover" [style.object-position]="h.pos">
        </div>
      }
      <!-- degradado para que se lea el texto -->
      <div class="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
      <div class="absolute inset-x-0 bottom-10 sm:bottom-14 flex flex-col items-center gap-5 px-4 text-center">
        <p class="font-script text-5xl sm:text-6xl text-white [text-shadow:0_2px_12px_rgba(0,0,0,.55)]">Moda para todas las tallas</p>
        <a routerLink="/tienda" [queryParams]="{ novedades: 1 }"
           class="bg-white text-ink px-10 py-4 text-xs sm:text-sm tracking-[0.3em] uppercase shadow-lg hover:bg-pine hover:text-white transition">
          Descubrir novedades
        </a>
      </div>
    </section>

    <!-- 2. Novedades -->
    <section class="pt-20">
      <h2 class="text-center text-4xl sm:text-5xl uppercase">Novedades</h2>
      <p class="text-center mt-3 text-[11px] tracking-[0.3em] uppercase text-ink-soft">Recién llegado a la tienda</p>
      <div class="mt-10 grid grid-cols-2 md:grid-cols-4">
        @for (p of novedades(); track p.id) { <app-producto-card [producto]="p" /> }
      </div>
      @if (error()) {
        <p class="text-center text-ink-soft mt-8">No se pudo cargar el catálogo. ¿Está arrancado el backend (puerto 8090)?</p>
      }
      <div class="text-center mt-10">
        <a routerLink="/tienda" [queryParams]="{ novedades: 1 }" class="inline-block border border-ink px-10 py-3.5 text-xs tracking-[0.25em] uppercase hover:bg-ink hover:text-white transition">Ver todas las novedades</a>
      </div>
    </section>

    <!-- 3. Ofertas -->
    @if (ofertas().length) {
      <section class="pt-24">
        <h2 class="text-center text-4xl sm:text-5xl uppercase">Descuentos hasta 20%</h2>
        <div class="text-center mt-6">
          <a routerLink="/tienda" [queryParams]="{ ofertas: 1 }" class="inline-block border border-ink px-10 py-3.5 text-xs tracking-[0.25em] uppercase hover:bg-ink hover:text-white transition">Ver la selección con descuento</a>
        </div>
        <div class="mt-10 grid grid-cols-2 md:grid-cols-4">
          @for (p of ofertas(); track p.id) { <app-producto-card [producto]="p" /> }
        </div>
      </section>
    }

    <!-- 4. Ventajas -->
    <section class="mt-24 border-y border-stone">
      <div class="max-w-6xl mx-auto px-5 py-16 grid sm:grid-cols-3 gap-10 text-center">
        @for (v of ventajas; track v.titulo) {
          <div>
            <h3 class="text-2xl sm:text-3xl uppercase leading-tight">{{ v.titulo }}</h3>
            <a routerLink="/envios-y-devoluciones" class="mt-3 inline-block text-sm text-ink-soft underline underline-offset-4 hover:text-pine">{{ v.texto }}</a>
          </div>
        }
      </div>
    </section>

    <!-- 5. Outfit completo (conjuntos) -->
    @if (outfits().length) {
      <section class="pt-24">
        <h2 class="text-center text-5xl sm:text-7xl uppercase">Outfit completo</h2>
        <p class="text-center mt-4 text-[11px] tracking-[0.35em] uppercase text-ink-soft">Combinado y listo para ti</p>
        <div class="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          @for (p of outfits(); track p.id) {
            <div class="flex flex-col bg-white">
              <a [routerLink]="['/producto', p.id]" class="relative block aspect-[3/4] overflow-hidden bg-stone group">
                <img [src]="p.imagen" [alt]="p.nombre" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
                <span class="absolute top-3 left-3 bg-white text-[11px] tracking-[0.2em] uppercase px-3 py-1.5">Outfit completo</span>
                <span class="absolute top-[52px] left-3 bg-white text-sm px-3 py-1">
                  @if (p.precioAntes) { <span class="line-through text-ink-soft text-xs mr-1">{{ p.precioAntes | currency: 'EUR' : 'symbol' : '1.2-2' }}</span> }
                  <span [class.text-wine]="p.precioAntes">{{ p.precio | currency: 'EUR' : 'symbol' : '1.2-2' }}</span>
                </span>
              </a>
              <div class="px-4 pt-4 pb-8 flex flex-col flex-1">
                <a [routerLink]="['/producto', p.id]" class="text-[15px] uppercase tracking-wide hover:underline">{{ p.nombre }}</a>
                <p class="mt-1 text-sm text-ink-soft line-clamp-2">{{ p.descripcion }}</p>
                <p class="mt-4 text-xs text-ink-soft">Talla</p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  @for (t of p.tallas; track t) {
                    <button (click)="elegir(p.id, t)" class="min-w-10 h-9 px-2 border text-xs transition"
                            [class]="talla()[p.id] === t ? 'bg-ink text-white border-ink' : 'border-ink/25 hover:border-ink'">{{ t }}</button>
                  }
                </div>
                <button (click)="anadirOutfit(p)" [disabled]="!talla()[p.id]"
                        class="mt-5 w-full bg-ink text-white py-3.5 text-xs tracking-[0.25em] uppercase flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-pine transition">
                  <span class="material-symbols-outlined" style="font-size:18px">{{ anadido() === p.id ? 'check' : 'local_mall' }}</span>
                  {{ anadido() === p.id ? 'Añadido' : 'Añadir a la bolsa' }}
                </button>
              </div>
            </div>
          }
        </div>
      </section>
    }

    <!-- 6. Clientas MiMi -->
    <section class="pt-24">
      <h2 class="text-center text-5xl sm:text-7xl uppercase">Clientas MiMi</h2>
      <p class="text-center mt-4 text-[11px] tracking-[0.35em] uppercase text-pine">Inspírate con sus looks</p>
      <div class="mt-12 flex gap-4 overflow-x-auto snap-x snap-mandatory px-4 lg:px-10 pb-4 [scrollbar-width:thin]">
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
      </div>
      <p class="text-center mt-6 text-sm text-ink-soft">¿Te has comprado algo en MiMi? Etiquétanos en Instagram
        <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener" class="underline">&#64;mimi_modaycomplementos</a></p>
    </section>

    <!-- 7. Nuestras colecciones -->
    <section class="pt-24">
      <h2 class="text-center text-4xl sm:text-5xl uppercase">Nuestras colecciones</h2>
      <div class="mt-10 grid grid-cols-2 md:grid-cols-3">
        @for (c of categorias; track c.nombre) {
          <a routerLink="/tienda" [queryParams]="c.params"
             class="group relative aspect-[3/4] md:aspect-[4/5] overflow-hidden bg-stone grid place-items-center">
            <img [src]="c.img" [alt]="c.nombre" loading="lazy" class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
            <span class="relative bg-[#8a6670]/90 text-white px-5 py-2.5 text-sm sm:text-base uppercase tracking-[0.15em]">{{ c.nombre }}</span>
          </a>
        }
      </div>
    </section>

    <!-- 8. Sobre nosotras -->
    <section id="sobre" class="pt-24 overflow-hidden">
      <div class="max-w-[1400px] mx-auto px-5 lg:px-10 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
        <div class="relative">
          <h2 class="relative z-10 font-display uppercase leading-[0.9] text-[13vw] lg:text-[6.2vw] tracking-tight">
            Sobre<br><span class="inline-block pl-[8%]">nosotras</span>
          </h2>
          <div class="-mt-[6vw] lg:-mt-[3vw] ml-auto w-[78%] aspect-[4/5] overflow-hidden bg-stone">
            <img src="/img/productos/22.jpg" alt="Interior de la tienda MiMi" class="w-full h-full object-cover">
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
    <section class="max-w-7xl mx-auto px-5 mt-24">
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

    <!-- 10. Cierre a dos fotos -->
    <section class="mt-24 grid md:grid-cols-2">
      @for (h of cierre; track h.img) {
        <a href="https://www.instagram.com/mimi_modaycomplementos/" target="_blank" rel="noopener" class="relative h-[60vh] md:h-[80vh] overflow-hidden bg-stone group">
          <img [src]="h.img" [alt]="h.alt" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700">
        </a>
      }
    </section>
    <!-- Síguenos: banda rosa -->
    <section class="bg-blush -mb-24">
      <div class="max-w-6xl mx-auto px-6 py-12 sm:py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
        <div class="text-center md:text-left">
          <p class="font-script text-5xl text-pine-dark">Síguenos</p>
          <p class="mt-2 text-sm text-ink-soft">Lo nuevo de la tienda, antes que nadie</p>
        </div>
        <div class="flex flex-col items-center md:items-start gap-4">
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
  private tienda = inject(TiendaService);
  private carrito = inject(CarritoService);
  private todos = signal<Producto[]>([]);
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
