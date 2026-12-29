package com.tienda.ropa.catalogo;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Al arrancar, si la base de datos no tiene prendas, carga las de ejemplo. */
@Component
public class CatalogoSembrador implements ApplicationRunner {

    private final CatalogoService catalogo;

    public CatalogoSembrador(CatalogoService catalogo) {
        this.catalogo = catalogo;
    }

    @Override
    public void run(ApplicationArguments args) {
        catalogo.sembrar();
        catalogo.sembrarSubfiltros();
    }
}
