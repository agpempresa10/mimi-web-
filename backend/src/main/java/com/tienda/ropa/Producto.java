package com.tienda.ropa;

import java.util.List;

public record Producto(
        int id,
        String nombre,
        String categoria,
        double precio,
        Double precioAntes,
        String descripcion,
        List<Color> colores,
        List<String> tallas,
        boolean nuevo,
        boolean destacado,
        String tonoA,
        String tonoB,
        String imagen,
        String tipo,
        int stock,
        List<String> fotos,
        List<Variante> variantes) {

    /** Constructor de siempre (catálogo de ejemplo): sin fotos subidas ni variantes. */
    public Producto(int id, String nombre, String categoria, double precio, Double precioAntes, String descripcion,
                    List<Color> colores, List<String> tallas, boolean nuevo, boolean destacado, String tonoA,
                    String tonoB, String imagen, String tipo, int stock) {
        this(id, nombre, categoria, precio, precioAntes, descripcion, colores, tallas, nuevo, destacado, tonoA, tonoB,
                imagen, tipo, stock, List.of(), List.of());
    }

    public record Color(String nombre, String hex) {}

    /** Unidades disponibles de un color y una talla. */
    public record Variante(String color, String talla, int unidades) {}
}
