package com.tienda.ropa.cuenta;

import org.springframework.http.HttpStatus;

/** Error previsto de la API de cuentas, con el mensaje que verá la clienta. */
public class ApiException extends RuntimeException {

    private final HttpStatus estado;

    public ApiException(HttpStatus estado, String mensaje) {
        super(mensaje);
        this.estado = estado;
    }

    public HttpStatus estado() {
        return estado;
    }
}
