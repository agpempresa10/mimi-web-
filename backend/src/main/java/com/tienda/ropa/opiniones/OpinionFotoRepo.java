package com.tienda.ropa.opiniones;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OpinionFotoRepo extends JpaRepository<OpinionFoto, Long> {

    /** Pares (opinionId, fotoId) sin cargar los bytes de las fotos. */
    @Query("select f.opinionId, f.id from OpinionFoto f where f.opinionId in :ids order by f.id")
    List<Object[]> idsDe(@Param("ids") Collection<Long> ids);

    @Modifying
    @Query("delete from OpinionFoto f where f.opinionId in :ids")
    void borrarDe(@Param("ids") Collection<Long> ids);
}
