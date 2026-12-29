package com.tienda.ropa.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Subfiltro de una categoría (Pantalones, Botas…). Se añaden y quitan desde el panel de administración. */
@Entity
@Table(name = "subfiltros")
public class Subfiltro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String categoria;

    @Column(nullable = false, length = 60)
    private String nombre;

    protected Subfiltro() {}

    public Subfiltro(String categoria, String nombre) {
        this.categoria = categoria;
        this.nombre = nombre;
    }

    public Long getId() { return id; }
    public String getCategoria() { return categoria; }
    public String getNombre() { return nombre; }
}
