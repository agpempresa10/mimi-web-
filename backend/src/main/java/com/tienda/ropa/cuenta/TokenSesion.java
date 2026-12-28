package com.tienda.ropa.cuenta;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

/**
 * Sesión iniciada o enlace de recuperar contraseña. Del token solo se guarda su huella (SHA-256):
 * si alguien viera la base de datos no podría usarlo.
 */
@Entity
@Table(name = "tokens", uniqueConstraints = @UniqueConstraint(columnNames = "token_hash"))
public class TokenSesion {

    public static final String SESION = "SESION";
    public static final String RECUPERACION = "RECUPERACION";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "token_hash", nullable = false, length = 64)
    private String tokenHash;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(nullable = false, length = 20)
    private String tipo;

    @Column(nullable = false)
    private Instant expira;

    protected TokenSesion() {}

    public TokenSesion(String tokenHash, Usuario usuario, String tipo, Instant expira) {
        this.tokenHash = tokenHash;
        this.usuario = usuario;
        this.tipo = tipo;
        this.expira = expira;
    }

    public Usuario getUsuario() { return usuario; }
    public Instant getExpira() { return expira; }
}
