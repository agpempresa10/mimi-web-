package com.tienda.ropa.opiniones;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Opinión de una clienta sobre una prenda. Nace PENDIENTE y solo se ve en la web cuando el admin la aprueba. */
@Entity
@Table(name = "opiniones")
public class Opinion {

    public static final String PENDIENTE = "PENDIENTE";
    public static final String APROBADA = "APROBADA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "usuario_id", nullable = false)
    private Long usuarioId;

    /** Nombre que se enseña en la web, p. ej. "Ana M." */
    @Column(nullable = false, length = 60)
    private String nombre;

    @Column(name = "producto_id", nullable = false)
    private int productoId;

    @Column(nullable = false)
    private int estrellas;

    @Column(nullable = false, length = 1000)
    private String texto;

    @Column(nullable = false, length = 12)
    private String estado = PENDIENTE;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn = Instant.now();

    public Long getId() { return id; }
    public Long getUsuarioId() { return usuarioId; }
    public void setUsuarioId(Long usuarioId) { this.usuarioId = usuarioId; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public int getProductoId() { return productoId; }
    public void setProductoId(int productoId) { this.productoId = productoId; }
    public int getEstrellas() { return estrellas; }
    public void setEstrellas(int estrellas) { this.estrellas = estrellas; }
    public String getTexto() { return texto; }
    public void setTexto(String texto) { this.texto = texto; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public Instant getCreadoEn() { return creadoEn; }
}
