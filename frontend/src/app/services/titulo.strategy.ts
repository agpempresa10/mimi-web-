import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const MARCA = 'MiMi moda y complementos';
export const DESCRIPCION = 'MiMi & MiMi Kids: moda de mujer, calzado, bolsos, complementos y moda infantil de 0 a 14 años. Tienda en Avenida de la Viñuela y envíos 24/48 h.';

/** Pone el título de cada página como "Página · MiMi moda y complementos". */
@Injectable({ providedIn: 'root' })
export class TituloStrategy extends TitleStrategy {
  private title = inject(Title);
  private meta = inject(Meta);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const titulo = this.buildTitle(snapshot);
    // Descripción por defecto; páginas como la de producto la cambian al cargar sus datos
    this.meta.updateTag({ name: 'description', content: DESCRIPCION });
    // Las páginas sin título en la ruta (p. ej. producto) lo ponen ellas mismas
    if (titulo) this.title.setTitle(`${titulo} · ${MARCA}`);
  }
}
