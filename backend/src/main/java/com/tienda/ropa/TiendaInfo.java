package com.tienda.ropa;

import java.math.BigDecimal;
import java.util.List;

/** Información pública de la tienda que consume el frontend. */
public record TiendaInfo(
        String nombre,
        String lema,
        String ciudad,
        String direccion,
        String horario,
        String whatsapp,
        String email,
        String telefono,
        String instagram,
        String titular,
        String nif,
        BigDecimal costeEnvio,
        BigDecimal envioGratisDesde,
        List<String> categorias,
        boolean pagoDemo) {}
