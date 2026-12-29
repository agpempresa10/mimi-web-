package com.tienda.ropa.catalogo;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProductoRepo extends JpaRepository<ProductoEntidad, Integer> {

    List<ProductoEntidad> findByActivoTrueOrderByIdAsc();

    List<ProductoEntidad> findAllByOrderByIdAsc();

    long countByCategoriaAndTipo(String categoria, String tipo);

    @Query("select coalesce(max(p.id), 0) from ProductoEntidad p")
    int maxId();
}
