package com.tienda.ropa;

/** El carrito trae algo que no cuadra con el catálogo (producto, talla o color inexistente). */
public class PedidoInvalidoException extends RuntimeException {
    public PedidoInvalidoException(String mensaje) {
        super(mensaje);
    }
}
