import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Opinion {
  id: number; productoId: number; producto: string; nombre: string; estrellas: number;
  texto: string; fotos: number[]; fecha: string;
  /** Solo en las opiniones de ejemplo: fotos que no vienen de la base de datos. */
  urls?: string[];
}
export interface OpinionAdmin extends Opinion { email: string | null; estado: 'PENDIENTE' | 'APROBADA'; }

/** Opiniones de clientas con fotos. */
@Injectable({ providedIn: 'root' })
export class OpinionesService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/api`;

  publicas() { return firstValueFrom(this.http.get<Opinion[]>(`${this.api}/opiniones`)); }
  fotoUrl(id: number) { return `${this.api}/opiniones/fotos/${id}`; }
  /** Direcciones de todas las fotos de una opinión. */
  fotosDe(o: Opinion): string[] { return o.urls ?? o.fotos.map(f => this.fotoUrl(f)); }

  enviar(datos: FormData) { return firstValueFrom(this.http.post<{ mensaje: string }>(`${this.api}/opiniones`, datos)); }

  // ----- administración -----
  adminLista() { return firstValueFrom(this.http.get<OpinionAdmin[]>(`${this.api}/admin/opiniones`)); }
  async adminFoto(id: number): Promise<string> {
    const blob = await firstValueFrom(this.http.get(`${this.api}/admin/opiniones/fotos/${id}`, { responseType: 'blob' }));
    return URL.createObjectURL(blob);
  }
  adminCrear(datos: FormData) { return firstValueFrom(this.http.post<void>(`${this.api}/admin/opiniones`, datos)); }
  adminAprobar(id: number) { return firstValueFrom(this.http.put<void>(`${this.api}/admin/opiniones/${id}/aprobar`, {})); }
  adminEliminar(id: number) { return firstValueFrom(this.http.delete<void>(`${this.api}/admin/opiniones/${id}`)); }
}

/** Reduce una foto del móvil (varios MB) a un JPG de menos de ~800 KB para poder guardarla. */
export async function comprimirFoto(archivo: File, maxLado = 1400, maxBytes = 800_000): Promise<File> {
  const bmp = await createImageBitmap(archivo);
  const escala = Math.min(1, maxLado / Math.max(bmp.width, bmp.height));
  let ancho = Math.round(bmp.width * escala), alto = Math.round(bmp.height * escala);
  for (let intento = 0; intento < 6; intento++) {
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho; lienzo.height = alto;
    const ctx = lienzo.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(bmp, 0, 0, ancho, alto);
    for (const calidad of [0.85, 0.75, 0.65, 0.55]) {
      const blob = await new Promise<Blob | null>(r => lienzo.toBlob(r, 'image/jpeg', calidad));
      if (blob && blob.size <= maxBytes) { bmp.close?.(); return new File([blob], 'foto.jpg', { type: 'image/jpeg' }); }
    }
    ancho = Math.round(ancho * 0.8); alto = Math.round(alto * 0.8);
  }
  bmp.close?.();
  throw new Error('grande');
}
