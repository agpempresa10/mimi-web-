package com.tienda.ropa.catalogo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Ajustes sencillos de la web que cambia el admin (clave y valor). */
@Entity
@Table(name = "ajustes_web")
public class AjusteWeb {

    @Id
    @Column(length = 40)
    private String clave;

    @Column(nullable = false, length = 200)
    private String valor;

    protected AjusteWeb() {}

    public AjusteWeb(String clave, String valor) {
        this.clave = clave;
        this.valor = valor;
    }

    public String getClave() { return clave; }
    public String getValor() { return valor; }
}
