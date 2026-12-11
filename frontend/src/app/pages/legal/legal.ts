import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { INFO_POR_DEFECTO, TiendaService } from '../../services/tienda.service';

export type PaginaLegal = 'envios' | 'condiciones' | 'aviso-legal' | 'privacidad' | 'cookies';

/**
 * Páginas informativas y legales. Los datos del titular (nombre, NIF, dirección, email)
 * salen de backend/src/main/resources/application.properties: rellénalos antes de publicar.
 * Textos orientativos: conviene que los revise un asesor antes de abrir la tienda.
 */
@Component({
  selector: 'app-legal',
  imports: [RouterLink, CurrencyPipe],
  styles: `
    .prosa h2 { font-size: 1.5rem; margin-top: 2.5rem; }
    .prosa p, .prosa li { margin-top: .75rem; color: #5f4b4f; line-height: 1.7; }
    .prosa ul { list-style: disc; padding-left: 1.25rem; }
    .prosa a { text-decoration: underline; }
    .falta { background: #fde68a; color: #78350f; padding: 0 .35rem; border-radius: .25rem; }
  `,
  template: `
    <article class="max-w-3xl mx-auto px-5 pt-12 prosa">
      <h1 class="text-4xl sm:text-5xl">{{ titulo() }}</h1>

      @switch (pagina()) {
        @case ('envios') {
          <h2>Envíos</h2>
          <ul>
            <li>Enviamos a toda la península en <strong>24/48 horas laborables</strong> desde que se confirma el pago.</li>
            <li>Coste del envío: <strong>{{ info().costeEnvio | currency: 'EUR' : 'symbol' : '1.2-2' }}</strong>@if (info().envioGratisDesde > 0) {; gratis en pedidos desde {{ info().envioGratisDesde | currency: 'EUR' : 'symbol' : '1.2-2' }}}.</li>
            <li>Para envíos a Baleares, Canarias, Ceuta o Melilla escríbenos antes por WhatsApp al {{ info().telefono }} y te damos precio.</li>
            <li>También puedes recoger tu pedido o hacer cambios en nuestra tienda: {{ info().direccion }} (horario: {{ info().horario }}).</li>
            <li>Los pedidos hechos en fin de semana o festivo salen el siguiente día laborable.</li>
          </ul>
          <h2>Cambios y devoluciones</h2>
          <ul>
            <li>Tienes <strong>14 días naturales</strong> desde que recibes el pedido para devolverlo o cambiarlo, sin necesidad de dar explicaciones.</li>
            <li>Las prendas deben estar sin usar, con sus etiquetas y en su embalaje original.</li>
            <li>Por higiene, no se admiten devoluciones de artículos desprecintados como ropa interior o pendientes, salvo defecto.</li>
            <li>Para solicitar una devolución, escríbenos con tu número de pedido a <span [innerHTML]="contacto()"></span>. Te indicaremos cómo enviarla.</li>
            <li>Los gastos de envío de la devolución corren a cargo del cliente, salvo que el artículo sea defectuoso o nos hayamos equivocado.</li>
            <li>Devolvemos el importe por el mismo método de pago en un máximo de 14 días desde que recibimos el artículo.</li>
          </ul>
        }

        @case ('condiciones') {
          <p>Estas condiciones regulan las compras en la tienda online de {{ info().nombre }}. Al hacer un pedido las aceptas.</p>
          <h2>1. Vendedor</h2>
          <p>Titular: <span [innerHTML]="dato(info().titular, 'nombre del titular')"></span> · NIF: <span [innerHTML]="dato(info().nif, 'NIF')"></span><br>
             Domicilio: <span [innerHTML]="dato(info().direccion, 'dirección')"></span> · Contacto: <span [innerHTML]="contacto()"></span></p>
          <h2>2. Precios</h2>
          <p>Los precios incluyen IVA. Los gastos de envío se muestran en la bolsa antes de pagar.</p>
          <h2>3. Pedido y pago</h2>
          <p>El pago se hace en la pasarela segura de Stripe con tarjeta, Apple Pay, Google Pay u otros métodos que aparezcan en ella.
             Nunca vemos ni guardamos los datos de tu tarjeta. El pedido se confirma cuando el pago se completa y recibes el recibo por email.</p>
          <h2>4. Disponibilidad</h2>
          <p>Somos una tienda pequeña y las unidades son limitadas. Si un artículo se agota después de tu compra, te avisaremos y te
             devolveremos el importe íntegro o te propondremos un cambio.</p>
          <h2>5. Envío</h2>
          <p>Consulta los plazos y costes en <a routerLink="/envios-y-devoluciones">Envíos y devoluciones</a>.</p>
          <h2>6. Derecho de desistimiento</h2>
          <p>Como consumidor, puedes desistir de la compra en 14 días naturales desde la entrega, conforme al Real Decreto Legislativo 1/2007.
             Para ejercerlo, comunícanoslo por escrito (email o WhatsApp) con tu número de pedido.</p>
          <h2>7. Garantía</h2>
          <p>Los productos tienen la garantía legal de conformidad de 3 años. Si algo llega defectuoso, escríbenos y lo solucionamos.</p>
          <h2>8. Legislación</h2>
          <p>Estas condiciones se rigen por la ley española. Puedes acudir también a la plataforma europea de resolución de litigios en línea:
             <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener">ec.europa.eu/consumers/odr</a>.</p>
        }

        @case ('aviso-legal') {
          <p>En cumplimiento de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE):</p>
          <ul>
            <li>Titular: <span [innerHTML]="dato(info().titular, 'nombre del titular')"></span></li>
            <li>NIF: <span [innerHTML]="dato(info().nif, 'NIF')"></span></li>
            <li>Domicilio: <span [innerHTML]="dato(info().direccion, 'dirección')"></span></li>
            <li>Contacto: <span [innerHTML]="contacto()"></span></li>
          </ul>
          <h2>Uso de la web</h2>
          <p>Quien navega por esta web se compromete a hacer un uso adecuado de sus contenidos. Las fotografías, textos y la marca
             {{ info().nombre }} son propiedad del titular y no pueden reproducirse sin permiso.</p>
          <h2>Responsabilidad</h2>
          <p>Hacemos lo posible para que la información sea correcta y esté actualizada, pero puede haber errores puntuales en precios o
             disponibilidad. Si ocurre, te avisaremos antes de enviar tu pedido.</p>
        }

        @case ('privacidad') {
          <h2>Responsable</h2>
          <p><span [innerHTML]="dato(info().titular, 'nombre del titular')"></span> (NIF <span [innerHTML]="dato(info().nif, 'NIF')"></span>).
             Contacto: <span [innerHTML]="contacto()"></span>.</p>
          <h2>Qué datos tratamos y para qué</h2>
          <ul>
            <li><strong>Datos del pedido</strong> (nombre, email, teléfono, dirección de envío): para preparar y enviar tu pedido y atenderte.
              Base legal: ejecución del contrato de compraventa.</li>
            <li><strong>Datos de facturación</strong>: los conservamos el tiempo que exige la normativa fiscal y mercantil.</li>
            <li><strong>Pago</strong>: lo gestiona Stripe Payments Europe Ltd., que actúa como responsable independiente. Nosotros no recibimos
              los datos de tu tarjeta. Más información en <a href="https://stripe.com/es/privacy" target="_blank" rel="noopener">stripe.com/es/privacy</a>.</li>
          </ul>
          <h2>Con quién los compartimos</h2>
          <p>Solo con la empresa de transporte que entrega tu pedido y con los proveedores necesarios para que la tienda funcione. No vendemos tus datos.</p>
          <h2>Tus derechos</h2>
          <p>Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad de tus datos escribiéndonos a
             <span [innerHTML]="contacto()"></span>. Si no quedas satisfecho/a, puedes reclamar ante la Agencia Española de Protección de Datos
             (<a href="https://www.aepd.es" target="_blank" rel="noopener">aepd.es</a>).</p>
        }

        @case ('cookies') {
          <p>Esta web <strong>no usa cookies de publicidad ni de analítica</strong>, por eso no te mostramos ningún banner de consentimiento.</p>
          <h2>Qué guardamos en tu navegador</h2>
          <ul>
            <li><strong>Tu bolsa de compra y tus favoritos</strong> (almacenamiento local del navegador, claves <code>myc-carrito</code> y <code>myc-favoritos</code>):
              son imprescindibles para que la tienda funcione y no salen de tu dispositivo hasta que pagas.</li>
            <li><strong>Tipografías e iconos</strong>: se cargan desde Google Fonts, que recibe la dirección IP de tu navegador para
              servirlos. No instalan cookies. Más información en <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">policies.google.com/privacy</a>.</li>
            <li><strong>Pasarela de pago</strong>: al pagar, Stripe usa sus propias cookies técnicas para procesar el pago de forma segura y prevenir el fraude.</li>
          </ul>
          <p>Puedes borrar estos datos cuando quieras desde la configuración de tu navegador (perderás la bolsa y los favoritos).</p>
        }
      }

      <p class="mt-12 text-xs">Última actualización: diciembre de 2026 · <a routerLink="/tienda">Volver a la tienda</a></p>
    </article>
  `
})
export class Legal {
  private route = inject(ActivatedRoute);
  private tienda = inject(TiendaService);

  pagina = toSignal(this.route.data.pipe(map(d => d['pagina'] as PaginaLegal)), { initialValue: 'envios' as PaginaLegal });
  info = toSignal(this.tienda.info().pipe(catchError(() => of(INFO_POR_DEFECTO))), { initialValue: INFO_POR_DEFECTO });

  titulo = computed(() => ({
    'envios': 'Envíos y devoluciones',
    'condiciones': 'Condiciones de venta',
    'aviso-legal': 'Aviso legal',
    'privacidad': 'Política de privacidad',
    'cookies': 'Política de cookies',
  })[this.pagina()]);

  /** Muestra el dato o un aviso resaltado si aún no está configurado. */
  dato(valor: string, nombre: string): string {
    return valor ? this.escapar(valor) : `<span class="falta">[${nombre} pendiente]</span>`;
  }

  contacto(): string {
    const { email, instagram, telefono, whatsapp } = this.info();
    if (email) return `<a href="mailto:${this.escapar(email)}">${this.escapar(email)}</a>`;
    if (telefono && whatsapp) return `<a href="https://wa.me/${this.escapar(whatsapp)}" target="_blank" rel="noopener">${this.escapar(telefono)} (teléfono y WhatsApp)</a>`;
    return `<a href="https://www.instagram.com/${this.escapar(instagram)}/" target="_blank" rel="noopener">@${this.escapar(instagram)}</a>`;
  }

  private escapar(t: string) {
    return t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  }
}
