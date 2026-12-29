import { CanActivateFn, Router, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './services/auth.service';

/** Zona privada: sin sesión abre la ventana de iniciar sesión y vuelve aquí al entrar. */
const soloConSesion: CanActivateFn = async (_ruta, estado) => {
  const auth = inject(AuthService);
  await auth.listo;
  if (auth.usuario()) return true;
  auth.abrir('login', estado.url);
  return inject(Router).createUrlTree(['/']);
};

const legal = () => import('./pages/legal/legal').then(m => m.Legal);

/** Panel de administración: solo cuentas con rol ADMIN. */
const soloAdmin: CanActivateFn = async (_ruta, estado) => {
  const auth = inject(AuthService);
  await auth.listo;
  if (auth.esAdmin()) return true;
  if (!auth.usuario()) auth.abrir('login', estado.url);
  return inject(Router).createUrlTree(['/']);
};

export const routes: Routes = [
  { path: '', title: 'Moda para cada etapa', loadComponent: () => import('./pages/home/home').then(m => m.Home) },
  { path: 'tienda', loadComponent: () => import('./pages/tienda/tienda').then(m => m.Tienda) },
  { path: 'producto/:id', loadComponent: () => import('./pages/producto/producto').then(m => m.ProductoPage) },
  { path: 'favoritos', title: 'Mis favoritos', loadComponent: () => import('./pages/favoritos/favoritos').then(m => m.Favoritos) },
  { path: 'sobre-nosotras', title: 'Sobre nosotras', loadComponent: () => import('./pages/sobre-nosotras/sobre-nosotras').then(m => m.SobreNosotras) },
  { path: 'carrito', title: 'Tu bolsa', loadComponent: () => import('./pages/carrito/carrito').then(m => m.Carrito) },
  { path: 'pedido/confirmado', title: 'Pedido confirmado', loadComponent: () => import('./pages/pedido/pedido-confirmado').then(m => m.PedidoConfirmado) },
  { path: 'cuenta', title: 'Mi cuenta', canActivate: [soloConSesion], loadComponent: () => import('./pages/cuenta/cuenta').then(m => m.Cuenta) },
  { path: 'opiniones', title: 'Valoraciones y opiniones', loadComponent: () => import('./pages/opiniones/opiniones').then(m => m.Opiniones) },
  { path: 'opinion', title: 'Comparte tu look', canActivate: [soloConSesion], loadComponent: () => import('./pages/opinion-nueva/opinion-nueva').then(m => m.OpinionNueva) },
  { path: 'admin', title: 'Administración', canActivate: [soloAdmin], loadComponent: () => import('./pages/admin/admin').then(m => m.Admin) },
  { path: 'restablecer', title: 'Nueva contraseña', loadComponent: () => import('./pages/cuenta/restablecer').then(m => m.Restablecer) },
  { path: 'envios-y-devoluciones', title: 'Envíos y devoluciones', data: { pagina: 'envios' }, loadComponent: legal },
  { path: 'condiciones-de-venta', title: 'Condiciones de venta', data: { pagina: 'condiciones' }, loadComponent: legal },
  { path: 'aviso-legal', title: 'Aviso legal', data: { pagina: 'aviso-legal' }, loadComponent: legal },
  { path: 'privacidad', title: 'Política de privacidad', data: { pagina: 'privacidad' }, loadComponent: legal },
  { path: 'cookies', title: 'Política de cookies', data: { pagina: 'cookies' }, loadComponent: legal },
  { path: '**', title: 'Página no encontrada', loadComponent: () => import('./pages/no-encontrado/no-encontrado').then(m => m.NoEncontrado) },
];
