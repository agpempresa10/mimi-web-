package com.tienda.ropa.catalogo;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FotoProductoRepo extends JpaRepository<FotoProducto, Long> {

    /** Pares (idProducto, idFoto) sin descargar los bytes, en el orden de la galería. */
    @Query("select f.productoId, f.id from FotoProducto f where f.productoId in :ids order by f.orden, f.id")
    List<Object[]> idsDe(@Param("ids") Collection<Integer> ids);

    @Query("select coalesce(min(f.orden), 0) from FotoProducto f where f.productoId = :id")
    int menorOrden(@Param("id") Integer id);

    @Query("select coalesce(max(f.orden), 0) from FotoProducto f where f.productoId = :id")
    int mayorOrden(@Param("id") Integer id);

    long countByProductoId(Integer productoId);

    @Modifying
    @Query("delete from FotoProducto f where f.productoId = :id")
    void borrarDe(@Param("id") Integer id);
}
