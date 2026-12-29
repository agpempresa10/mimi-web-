import { Opinion } from './opiniones.service';

/** Opiniones de ejemplo para enseñar la web antes de tener clientas reales. */
export const EJEMPLOS: Opinion[] = [
  { id: -1, productoId: 24, producto: 'Conjunto camiseta volantes y pantalón vichy', nombre: 'Lucía M.', estrellas: 5,
    texto: 'Me ha encantado el conjunto, es muy cómodo y queda precioso. La talla me ha venido perfecta y el tejido es fresquito. Ya me he llevado otro para mi hermana. ¡Súper recomendable!',
    fotos: [], urls: ['/img/productos/24.jpg', '/img/productos/23.jpg'], fecha: '2026-12-20T10:00:00Z' },
  { id: -2, productoId: 2, producto: 'Pantalón palazzo fluido', nombre: 'Carmen R.', estrellas: 5,
    texto: 'Un pantalón buenísimo, cae muy bien y es comodísimo para todo el día. Lo combino con camisa y con camiseta y siempre acierto. El envío llegó rapidísimo.',
    fotos: [], urls: ['/img/productos/2.jpg', '/img/productos/1.jpg'], fecha: '2026-12-18T10:00:00Z' },
  { id: -3, productoId: 25, producto: 'Conjunto top punto y pantalón palmeras', nombre: 'Marta G.', estrellas: 5,
    texto: 'Lo compré para las vacaciones y fue todo un acierto. El estampado es todavía más bonito en persona y el top se ajusta genial. Me han preguntado dónde lo había comprado varias veces.',
    fotos: [], urls: ['/img/productos/25.jpg', '/img/productos/22.jpg'], fecha: '2026-12-15T10:00:00Z' },
  { id: -4, productoId: 6, producto: 'Blusa fruncida', nombre: 'Ana P.', estrellas: 4,
    texto: 'Muy favorecedora, el fruncido disimula y queda elegante. El color es tal cual se ve en la web. Me ha encantado la atención en tienda, muy amables y atentas.',
    fotos: [], urls: ['/img/productos/6.jpg', '/img/productos/5.jpg'], fecha: '2026-12-12T10:00:00Z' },
  { id: -5, productoId: 23, producto: 'Conjunto blusa vichy y pantalón marino', nombre: 'Rocío S.', estrellas: 5,
    texto: 'Perfecto para la oficina y también para una cena. La blusa es ligera y el pantalón tiene muy buen corte. Calidad-precio inmejorable, volveré a comprar seguro.',
    fotos: [], urls: ['/img/productos/23.jpg', '/img/productos/24.jpg'], fecha: '2026-12-10T10:00:00Z' },
  { id: -6, productoId: 1, producto: 'Chaqueta corazón bordado', nombre: 'Paula T.', estrellas: 5,
    texto: 'Una chaqueta única, el bordado es precioso y está muy bien terminada. Es de esas prendas que te hacen el look. Me ha llegado muy bien empaquetada.',
    fotos: [], urls: ['/img/productos/1.jpg', '/img/productos/2.jpg'], fecha: '2026-12-08T10:00:00Z' },
];
