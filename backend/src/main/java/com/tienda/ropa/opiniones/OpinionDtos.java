package com.tienda.ropa.opiniones;

import java.time.Instant;
import java.util.List;

public final class OpinionDtos {

    private OpinionDtos() {}

    /** Lo que ve cualquiera en la web (solo opiniones aprobadas). */
    public record OpinionDto(Long id, int productoId, String producto, String nombre, int estrellas,
                             String texto, List<Long> fotos, Instant fecha) {}

    /** Lo que ve el admin: incluye email y estado. */
    public record OpinionAdminDto(Long id, int productoId, String producto, String nombre, String email,
                                  int estrellas, String texto, List<Long> fotos, String estado, Instant fecha) {}
}
