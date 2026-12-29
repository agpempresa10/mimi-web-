package com.tienda.ropa.opiniones;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Foto de una opinión, guardada en la base de datos (máx. ~1 MB, el front las reduce antes de subirlas). */
@Entity
@Table(name = "opinion_fotos")
public class OpinionFoto {

    /** Tamaño máximo por foto. Se queda por debajo del límite de columna binaria de H2 (1.048.576). */
    public static final int MAX_BYTES = 1_000_000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "opinion_id", nullable = false)
    private Long opinionId;

    @Column(nullable = false, length = 40)
    private String tipo;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false, length = MAX_BYTES)
    private byte[] datos;

    protected OpinionFoto() {}

    public OpinionFoto(Long opinionId, String tipo, byte[] datos) {
        this.opinionId = opinionId;
        this.tipo = tipo;
        this.datos = datos;
    }

    public Long getId() { return id; }
    public Long getOpinionId() { return opinionId; }
    public String getTipo() { return tipo; }
    public byte[] getDatos() { return datos; }
}
