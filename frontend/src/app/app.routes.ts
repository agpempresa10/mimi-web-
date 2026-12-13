import { Routes } from '@angular/router';

const legal = () => import('./pages/legal/legal').then(m => m.Legal);

export const routes: Routes = [
  { path: '', title: 'Moda para cada etapa', loadComponent: () => import('./pages/home/home').then(m => m.Home) },
  { path: 'tienda', loadComponent: () => import('./pages/tienda/tienda').then(m => m.Tienda) },
  { path: 'producto/:id', loadComponent: () => import('./pages/producto/producto').then(m => m.ProductoPage) },
  { path: 'favoritos', title: 'Mis favoritos', loadComponent: () => import('./pages/favoritos/favoritos').then(m => m.Favoritos) },
  { path: 'sobre-nosotras', title: 'Sobre nosotras', loadComponent: () => import('./pages/sobre-nosotras/sobre-nosotras').then(m => m.SobreNosotras) },
  { path: 'carrito', title: 'Tu bolsa', loadComponent: () => import('./pages/carrito/carrito').then(m => m.Carrito) },
  { path: 'pedido/confirmado', title: 'Pedido confirmado', loadComponent: () => import('./pages/pedido/pedido-confirmado').then(m => m.PedidoConfirmado) },
  { path: 'envios-y-devoluciones', title: 'Envíos y devoluciones', data: { pagina: 'envios' }, loadComponent: legal },
  { path: 'condiciones-de-venta', title: 'Condiciones de venta', data: { pagina: 'condiciones' }, loadComponent: legal },
  { path: 'aviso-legal', title: 'Aviso legal', data: { pagina: 'aviso-legal' }, loadComponent: legal },
  { path: 'privacidad', title: 'Política de privacidad', data: { pagina: 'privacidad' }, loadComponent: legal },
  { path: 'cookies', title: 'Política de cookies', data: { pagina: 'cookies' }, loadComponent: legal },
  { path: '**', title: 'Página no encontrada', loadComponent: () => import('./pages/no-encontrado/no-encontrado').then(m => m.NoEncontrado) },
];
