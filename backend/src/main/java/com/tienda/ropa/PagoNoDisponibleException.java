package com.tienda.ropa;

/** La pasarela de pago no ha respondido o ha rechazado la operación. */
public class PagoNoDisponibleException extends RuntimeException {
    public PagoNoDisponibleException(String mensaje, Throwable causa) {
        super(mensaje, causa);
    }
}
