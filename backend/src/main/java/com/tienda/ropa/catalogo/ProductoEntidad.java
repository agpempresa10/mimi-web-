package com.tienda.ropa.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

/** Una prenda de la tienda (tabla productos). El id se asigna a mano para conservar los ids de siempre. */
@Entity
@Table(name = "productos")
public class ProductoEntidad {

    @Id
    private Integer id;

    @Column(nullable = false, length = 160)
    private String nombre;

    @Column(nullable = false, length = 40)
    private String categoria;

    @Column(length = 60)
    private String tipo;

    /** Precio que paga la clienta (ya con el descuento aplicado). */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal precio;

    /** Precio normal, solo si la prenda está en descuento. */
    @Column(name = "precio_antes", precision = 10, scale = 2)
    private BigDecimal precioAntes;

    @Column(length = 2000)
    private String descripcion;

    @Column(nullable = false)
    private boolean nuevo;

    @Column(nullable = false)
    private boolean destacado;

    @Column(nullable = false)
    private boolean activo = true;

    @Column(name = "tono_a", length = 9)
    private String tonoA;

    @Column(name = "tono_b", length = 9)
    private String tonoB;

    /** Foto de siempre en /img/productos (solo las prendas de ejemplo). */
    @Column(name = "imagen_fija", length = 200)
    private String imagenFija;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn = Instant.now();

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getCategoria() { return categoria; }
    public void setCategoria(String categoria) { this.categoria = categoria; }
    public String getTipo() { return tipo; }
    public void setTipo(String tipo) { this.tipo = tipo; }
    public BigDecimal getPrecio() { return precio; }
    public void setPrecio(BigDecimal precio) { this.precio = precio; }
    public BigDecimal getPrecioAntes() { return precioAntes; }
    public void setPrecioAntes(BigDecimal precioAntes) { this.precioAntes = precioAntes; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public boolean isNuevo() { return nuevo; }
    public void setNuevo(boolean nuevo) { this.nuevo = nuevo; }
    public boolean isDestacado() { return destacado; }
    public void setDestacado(boolean destacado) { this.destacado = destacado; }
    public boolean isActivo() { return activo; }
    public void setActivo(boolean activo) { this.activo = activo; }
    public String getTonoA() { return tonoA; }
    public void setTonoA(String tonoA) { this.tonoA = tonoA; }
    public String getTonoB() { return tonoB; }
    public void setTonoB(String tonoB) { this.tonoB = tonoB; }
    public String getImagenFija() { return imagenFija; }
    public void setImagenFija(String imagenFija) { this.imagenFija = imagenFija; }
    public Instant getCreadoEn() { return creadoEn; }
}
