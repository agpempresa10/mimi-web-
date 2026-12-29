package com.tienda.ropa.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Unidades de una prenda en un color y una talla concretos. */
@Entity
@Table(name = "producto_variantes")
public class VarianteEntidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "producto_id", nullable = false)
    private Integer productoId;

    @Column(nullable = false, length = 60)
    private String color;

    @Column(nullable = false, length = 9)
    private String hex;

    @Column(nullable = false, length = 40)
    private String talla;

    @Column(nullable = false)
    private int unidades;

    protected VarianteEntidad() {}

    public VarianteEntidad(Integer productoId, String color, String hex, String talla, int unidades) {
        this.productoId = productoId;
        this.color = color;
        this.hex = hex;
        this.talla = talla;
        this.unidades = unidades;
    }

    public Long getId() { return id; }
    public Integer getProductoId() { return productoId; }
    public String getColor() { return color; }
    public String getHex() { return hex; }
    public String getTalla() { return talla; }
    public int getUnidades() { return unidades; }
}
