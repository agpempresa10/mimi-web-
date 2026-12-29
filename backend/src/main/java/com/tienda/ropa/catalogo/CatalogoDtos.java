package com.tienda.ropa.catalogo;

import java.math.BigDecimal;
import java.util.List;

public final class CatalogoDtos {

    private CatalogoDtos() {}

    public record SubfiltroDto(Long id, String categoria, String nombre) {}

    public record SubfiltroForm(String categoria, String nombre) {}

    /** Unidades de un color y una talla (también es lo que envía el formulario). */
    public record VarianteForm(String color, String hex, String talla, int unidades) {}

    /**
     * Formulario de prenda. "precio" es el precio normal; si "descuento" es mayor que 0 (porcentaje),
     * el servidor calcula el precio rebajado y guarda el normal como precio anterior.
     */
    public record ProductoForm(String nombre, String categoria, String tipo, BigDecimal precio, Integer descuento,
                               String descripcion, boolean nuevo, boolean destacado, boolean activo,
                               List<VarianteForm> variantes) {}

    public record ProductoAdmin(int id, String nombre, String categoria, String tipo, BigDecimal precio, int descuento,
                                BigDecimal precioFinal, String descripcion, boolean nuevo, boolean destacado,
                                boolean activo, List<VarianteForm> variantes, List<Long> fotos, String imagenFija) {}
}
