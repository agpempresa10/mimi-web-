import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface VarianteForm { color: string; hex: string; talla: string; unidades: number; }

export interface PrendaAdmin {
  id: number; nombre: string; categoria: string; tipo: string | null;
  /** Precio normal (sin descuento). */
  precio: number; descuento: number; precioFinal: number;
  descripcion: string; nuevo: boolean; destacado: boolean; activo: boolean;
  variantes: VarianteForm[]; fotos: number[]; imagenFija: string | null;
}

export interface PrendaForm {
  nombre: string; categoria: string; tipo: string; precio: number; descuento: number;
  descripcion: string; nuevo: boolean; destacado: boolean; activo: boolean; variantes: VarianteForm[];
}

/** Gestión de prendas desde el panel de administración. */
@Injectable({ providedIn: 'root' })
export class CatalogoAdminService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/api`;

  lista() { return firstValueFrom(this.http.get<PrendaAdmin[]>(`${this.api}/admin/productos`)); }
  async crear(f: PrendaForm) { return (await firstValueFrom(this.http.post<{ id: number }>(`${this.api}/admin/productos`, f))).id; }
  actualizar(id: number, f: PrendaForm) { return firstValueFrom(this.http.put<void>(`${this.api}/admin/productos/${id}`, f)); }
  eliminar(id: number) { return firstValueFrom(this.http.delete<void>(`${this.api}/admin/productos/${id}`)); }

  cambiarDescuentoMax(n: number) { return firstValueFrom(this.http.put<void>(`${this.api}/admin/ajustes/descuento/${n}`, {})); }
  anadirSubfiltro(categoria: string, nombre: string) { return firstValueFrom(this.http.post<void>(`${this.api}/admin/subfiltros`, { categoria, nombre })); }
  quitarSubfiltro(id: number) { return firstValueFrom(this.http.delete<void>(`${this.api}/admin/subfiltros/${id}`)); }

  fotoUrl(id: number) { return `${environment.apiUrl}/api/productos/fotos/${id}`; }
  subirFotos(id: number, archivos: File[]) {
    const datos = new FormData();
    archivos.forEach(a => datos.append('fotos', a, a.name));
    return firstValueFrom(this.http.post<void>(`${this.api}/admin/productos/${id}/fotos`, datos));
  }
  borrarFoto(id: number, fotoId: number) { return firstValueFrom(this.http.delete<void>(`${this.api}/admin/productos/${id}/fotos/${fotoId}`)); }
  fotoPrincipal(id: number, fotoId: number) { return firstValueFrom(this.http.put<void>(`${this.api}/admin/productos/${id}/fotos/${fotoId}/principal`, {})); }
}
