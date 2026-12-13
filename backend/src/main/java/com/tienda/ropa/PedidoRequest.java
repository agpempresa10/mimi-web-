package com.tienda.ropa;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Lo que envía el carrito al pagar. Solo viajan ids, talla, color y cantidad:
 * los precios se calculan siempre en el servidor a partir del catálogo.
 */
public record PedidoRequest(@NotEmpty @Size(max = 30) List<@Valid Linea> lineas) {

    public record Linea(
            @Min(1) int productoId,
            @NotBlank @Size(max = 40) String talla,
            @NotBlank @Size(max = 60) String color,
            @Min(1) @Max(20) int cantidad) {}
}
