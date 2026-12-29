package com.tienda.ropa.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Foto de una prenda guardada en la base de datos. La de menor "orden" es la principal. */
@Entity
@Table(name = "producto_fotos")
public class FotoProducto {

    /** H2 admite hasta 1.048.576 bytes por columna binaria. */
    public static final int MAX_BYTES = 1_000_000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "producto_id", nullable = false)
    private Integer productoId;

    @Column(nullable = false)
    private int orden;

    @Column(nullable = false, length = 40)
    private String tipo;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false, length = MAX_BYTES)
    private byte[] datos;

    protected FotoProducto() {}

    public FotoProducto(Integer productoId, int orden, String tipo, byte[] datos) {
        this.productoId = productoId;
        this.orden = orden;
        this.tipo = tipo;
        this.datos = datos;
    }

    public Long getId() { return id; }
    public Integer getProductoId() { return productoId; }
    public int getOrden() { return orden; }
    public void setOrden(int orden) { this.orden = orden; }
    public String getTipo() { return tipo; }
    public byte[] getDatos() { return datos; }
}
