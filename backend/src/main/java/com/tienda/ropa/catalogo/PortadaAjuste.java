package com.tienda.ropa.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Ajuste de la portada de la home: una foto grande ("una") o dos fotos ("dos"). Siempre es la fila 1. */
@Entity
@Table(name = "portada_ajuste")
public class PortadaAjuste {

    @Id
    private int id = 1;

    @Column(nullable = false, length = 4)
    private String modo = "dos";

    protected PortadaAjuste() {}

    public PortadaAjuste(String modo) { this.modo = modo; }

    public String getModo() { return modo; }
}
