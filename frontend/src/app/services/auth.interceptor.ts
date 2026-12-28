import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { leerToken } from './sesion-token';

/** Añade el token de sesión a las llamadas a nuestra API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = leerToken();
  if (token && req.url.startsWith(`${environment.apiUrl}/api`)) {
    return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
  }
  return next(req);
};
