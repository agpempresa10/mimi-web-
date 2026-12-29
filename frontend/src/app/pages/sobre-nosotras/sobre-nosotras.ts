import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TIENDA_FISICA } from '../../services/tienda.service';
import { enlaceContacto } from '../../services/contacto';
import { PortadaService } from '../../services/portada.service';

/** Sobre nosotras: la historia de MiMi (texto facilitado por la tienda). */
@Component({
  selector: 'app-sobre-nosotras',
  imports: [RouterLink],
  template: `
    <!-- Cabecera -->
    <section class="bg-stone">
      <div class="max-w-6xl mx-auto px-5 py-14 md:py-20 grid md:grid-cols-[1fr_auto] gap-10 items-center">
        <div>
          <p class="font-script text-3xl text-pine">El origen de MiMi</p>
          <h1 class="mt-3 text-4xl sm:text-5xl lg:text-6xl leading-[1.08]">
            Moda para cada etapa,<br><em class="text-pine">estilo para cada historia</em>
          </h1>
          <p class="mt-6 text-lg text-ink-soft">Una historia de moda, ilusión y estilo.</p>
        </div>
        <img [src]="portada.url(13)" alt="Logo de MiMi moda y complementos y MiMi Kids" width="320" height="320"
             class="w-56 h-56 md:w-80 md:h-80 rounded-full shadow-xl mx-auto bg-white">
      </div>
    </section>

    <!-- Historia -->
    <section class="max-w-6xl mx-auto px-5 mt-16 md:mt-24 grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-12 md:gap-16 items-start">
      <div class="text-ink-soft leading-relaxed space-y-5 text-[17px]">
        <p class="text-ink text-xl leading-relaxed">MiMi nace de una pasión: la moda, los pequeños detalles y la ilusión de hacer sentir especial a cada persona.</p>
        <p>Lo que comenzó como un sueño de acercar las últimas tendencias a nuestras clientas ha ido creciendo hasta convertirse en un espacio
          donde la moda de mujer y la moda infantil comparten una misma esencia: vestir con personalidad, cariño y estilo.</p>
        <p>En MiMi creemos que cada etapa de la vida merece su propia forma de vestir. Por eso, apostamos por una selección de prendas y
          complementos para mujeres que buscan sentirse guapas, cómodas y seguras de sí mismas, y por colecciones infantiles llenas de encanto,
          modernidad y personalidad, pensadas para acompañar a los más pequeños desde sus primeros meses hasta su adolescencia.</p>
        <p>Nos encanta descubrir tendencias, cuidar cada detalle y seleccionar prendas especiales para que encuentres aquello que encaja contigo y con los tuyos.</p>
        <p>Queremos que MiMi sea mucho más que una tienda: un lugar donde encontrar inspiración, disfrutar de la moda y sentirte como en casa.</p>
      </div>
      <figure class="md:sticky md:top-32">
        <div class="relative aspect-[4/5] max-w-sm mx-auto overflow-hidden rounded-[2rem] shadow-xl">
          <img [src]="portada.url(10)" alt="Escaparate de la tienda MiMi" loading="lazy" decoding="async"
               class="absolute inset-0 w-full h-full object-cover">
        </div>
        <figcaption class="mt-3 text-center text-xs uppercase tracking-widest text-ink-soft">Nuestra tienda · {{ tienda.direccion }}</figcaption>
      </figure>
    </section>

    <!-- Dos mundos -->
    <section class="max-w-6xl mx-auto px-5 mt-20 grid sm:grid-cols-2 gap-4">
      <a routerLink="/tienda" [queryParams]="{ categoria: 'Ropa' }" class="group relative aspect-[4/3] overflow-hidden rounded-3xl flex items-end p-6">
        <img [src]="portada.url(11)" alt="" loading="lazy" decoding="async"
             class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
        <span class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></span>
        <span class="relative text-white">
          <span class="block font-display text-3xl">MiMi</span>
          <span class="block text-sm text-white/85 mt-1">Moda de mujer, calzado, bolsos y complementos</span>
        </span>
      </a>
      <a routerLink="/tienda" [queryParams]="{ categoria: 'MiMi Kids' }" class="group relative aspect-[4/3] overflow-hidden rounded-3xl flex items-end p-6">
        <img [src]="portada.url(12)" alt="" loading="lazy" decoding="async"
             class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105">
        <span class="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></span>
        <span class="relative text-white">
          <span class="block font-display text-3xl">MiMi Kids</span>
          <span class="block text-sm text-white/85 mt-1">Moda infantil, calzado y complementos, de los primeros meses a los 14 años</span>
        </span>
      </a>
    </section>

    <!-- Cita final -->
    <section class="max-w-3xl mx-auto px-5 mt-20 text-center">
      <p class="font-display italic text-3xl sm:text-4xl leading-snug text-pine-dark">
        Dos mundos, una misma esencia: vestir momentos, crear estilos y compartir ilusión.
      </p>
      <p class="mt-8 text-ink-soft leading-relaxed">Gracias por formar parte de nuestra historia. Porque MiMi también es un poquito de cada persona que confía en nosotros.</p>
      <p class="mt-4 font-script text-3xl text-pine">MiMi</p>
    </section>

    <!-- Visítanos -->
    <section class="max-w-6xl mx-auto px-5 mt-20">
      <div class="bg-stone rounded-3xl p-8 sm:p-12 text-center">
        <h2 class="text-3xl sm:text-4xl">Ven a conocernos</h2>
        <p class="mt-4 text-ink-soft">{{ tienda.direccion }} · {{ tienda.horario }}</p>
        <p class="mt-1 text-ink-soft">Teléfono y WhatsApp: <a [href]="'tel:+' + tienda.whatsapp" class="underline">{{ tienda.telefono }}</a></p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <a [href]="tienda.mapa" target="_blank" rel="noopener" class="btn btn-dark">Cómo llegar</a>
          <a [href]="whatsapp" target="_blank" rel="noopener" class="btn btn-outline">Escribir por WhatsApp</a>
        </div>
      </div>
    </section>
  `
})
export class SobreNosotras {
  tienda = TIENDA_FISICA;
  portada = inject(PortadaService);
  whatsapp = enlaceContacto();
}
