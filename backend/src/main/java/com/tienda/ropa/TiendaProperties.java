package com.tienda.ropa;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Datos de la tienda que se configuran en application.properties (prefijo "tienda.").
 * Así se pueden cambiar sin tocar código.
 */
@ConfigurationProperties(prefix = "tienda")
public record TiendaProperties(
        @DefaultValue("MiMi moda y complementos") String nombre,
        @DefaultValue("Moda para cada etapa, estilo para cada historia") String lema,
        @DefaultValue("") String ciudad,
        @DefaultValue("") String direccion,
        @DefaultValue("") String horario,
        @DefaultValue("") String whatsapp,
        @DefaultValue("") String email,
        @DefaultValue("") String telefono,
        @DefaultValue("mimi_modaycomplementos") String instagram,
        @DefaultValue("") String titular,
        @DefaultValue("") String nif,
        @DefaultValue("4.95") BigDecimal costeEnvio,
        @DefaultValue("0") BigDecimal envioGratisDesde,
        @DefaultValue("http://localhost:4210") String urlPublica,
        @DefaultValue("http://localhost:4210") List<String> corsOrigins) {

    /** Coste del envío para un subtotal dado (gratis a partir de envioGratisDesde, si es mayor que 0). */
    public BigDecimal envioPara(BigDecimal subtotal) {
        boolean gratis = envioGratisDesde.signum() > 0 && subtotal.compareTo(envioGratisDesde) >= 0;
        return gratis ? BigDecimal.ZERO : costeEnvio;
    }
}
