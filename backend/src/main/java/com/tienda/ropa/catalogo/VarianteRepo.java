package com.tienda.ropa.catalogo;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VarianteRepo extends JpaRepository<VarianteEntidad, Long> {

    List<VarianteEntidad> findByProductoIdInOrderByIdAsc(Collection<Integer> ids);

    @Modifying
    @Query("delete from VarianteEntidad v where v.productoId = :id")
    void borrarDe(@Param("id") Integer id);

    /** Resta unidades solo si quedan suficientes. Devuelve 1 si se ha podido y 0 si no. */
    @Modifying
    @Query("update VarianteEntidad v set v.unidades = v.unidades - :n "
            + "where v.productoId = :p and v.color = :c and v.talla = :t and v.unidades >= :n")
    int restar(@Param("p") Integer p, @Param("c") String c, @Param("t") String t, @Param("n") int n);

    @Modifying
    @Query("update VarianteEntidad v set v.unidades = v.unidades + :n "
            + "where v.productoId = :p and v.color = :c and v.talla = :t")
    int sumar(@Param("p") Integer p, @Param("c") String c, @Param("t") String t, @Param("n") int n);
}
