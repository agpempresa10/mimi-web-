package com.tienda.ropa.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Foto de la portada de la home (posición 1 = izquierda, 2 = derecha). */
@Entity
@Table(name = "portada_fotos")
public class PortadaFoto {

    @Id
    private int posicion;

    @Column(nullable = false, length = 40)
    private String tipo;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false, length = FotoProducto.MAX_BYTES)
    private byte[] datos;

    /** Cambia con cada subida para que el navegador no use una copia antigua. */
    @Column(nullable = false)
    private long version;

    protected PortadaFoto() {}

    public PortadaFoto(int posicion, String tipo, byte[] datos, long version) {
        this.posicion = posicion;
        this.tipo = tipo;
        this.datos = datos;
        this.version = version;
    }

    public int getPosicion() { return posicion; }
    public String getTipo() { return tipo; }
    public byte[] getDatos() { return datos; }
    public long getVersion() { return version; }
}
