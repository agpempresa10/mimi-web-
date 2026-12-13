package com.tienda.ropa;

import java.math.BigDecimal;
import java.util.List;

/** Pedido ya validado contra el catálogo, con importes calculados en el servidor. */
public record Pedido(String referencia, List<Linea> lineas, BigDecimal subtotal, BigDecimal envio, BigDecimal total) {

    public record Linea(Producto producto, String talla, String color, int cantidad, BigDecimal precioUnidad) {
        public BigDecimal importe() {
            return precioUnidad.multiply(BigDecimal.valueOf(cantidad));
        }
    }
}
