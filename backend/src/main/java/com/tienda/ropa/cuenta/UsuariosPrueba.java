package com.tienda.ropa.cuenta;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cuentas de prueba SOLO para desarrollo local (base de datos H2 por defecto):
 * usuaria 123 / contraseña 123 y administradora 1234 / contraseña 1234.
 * Se desactivan solas si usas otra base de datos (DB_URL) o con DEV_USUARIOS_PRUEBA=false.
 */
@Component
public class UsuariosPrueba {

    private static final Logger log = LoggerFactory.getLogger(UsuariosPrueba.class);

    private final UsuarioRepo usuarios;
    private final PasswordEncoder encoder;
    private final boolean activo;

    public UsuariosPrueba(UsuarioRepo usuarios, PasswordEncoder encoder,
                          @Value("${dev.usuarios-prueba:false}") boolean activo,
                          @Value("${spring.datasource.url:}") String url) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.activo = activo && url.startsWith("jdbc:h2:");
    }

    @EventListener(ApplicationReadyEvent.class)
    public void crear() {
        if (!activo) return;
        crear("123", "Usuaria Prueba", "CLIENTA");
        crear("1234", "Admin Prueba", "ADMIN");
        log.warn("CUENTAS DE PRUEBA activas (solo local): 123/123 y admin 1234/1234. No las uses en producción.");
    }

    private void crear(String id, String nombre, String rol) {
        Usuario u = usuarios.findByEmail(id).orElseGet(Usuario::new);
        u.setNombre(nombre);
        u.setEmail(id);
        u.setPasswordHash(encoder.encode(id));
        u.setRol(rol);
        usuarios.save(u);
    }
}
