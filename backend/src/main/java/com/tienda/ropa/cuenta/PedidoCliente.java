package com.tienda.ropa.cuenta;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** Pedido guardado (con o sin cuenta). Si la clienta tenía sesión iniciada, queda en "Mis pedidos". */
@Entity
@Table(name = "pedidos_cliente", uniqueConstraints = @UniqueConstraint(columnNames = "referencia"))
public class PedidoCliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String referencia;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn = Instant.now();

    /** pagado, pendiente o cancelado. */
    @Column(nullable = false, length = 20)
    private String estado;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal envio;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal total;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "pedido_lineas", joinColumns = @JoinColumn(name = "pedido_id"))
    private List<Linea> lineas = new ArrayList<>();

    @Embeddable
    public static class Linea {
        @Column(name = "producto_id")
        private int productoId;
        @Column(length = 160)
        private String nombre;
        @Column(length = 60)
        private String color;
        @Column(length = 40)
        private String talla;
        private int cantidad;
        @Column(name = "precio_unidad", precision = 10, scale = 2)
        private BigDecimal precioUnidad;
        @Column(length = 200)
        private String imagen;

        protected Linea() {}

        public Linea(int productoId, String nombre, String color, String talla, int cantidad,
                     BigDecimal precioUnidad, String imagen) {
            this.productoId = productoId;
            this.nombre = nombre;
            this.color = color;
            this.talla = talla;
            this.cantidad = cantidad;
            this.precioUnidad = precioUnidad;
            this.imagen = imagen;
        }

        public int getProductoId() { return productoId; }
        public String getNombre() { return nombre; }
        public String getColor() { return color; }
        public String getTalla() { return talla; }
        public int getCantidad() { return cantidad; }
        public BigDecimal getPrecioUnidad() { return precioUnidad; }
        public String getImagen() { return imagen; }
    }

    public Long getId() { return id; }
    public String getReferencia() { return referencia; }
    public void setReferencia(String referencia) { this.referencia = referencia; }
    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }
    public Instant getCreadoEn() { return creadoEn; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }
    public BigDecimal getEnvio() { return envio; }
    public void setEnvio(BigDecimal envio) { this.envio = envio; }
    public BigDecimal getTotal() { return total; }
    public void setTotal(BigDecimal total) { this.total = total; }
    public List<Linea> getLineas() { return lineas; }
}
