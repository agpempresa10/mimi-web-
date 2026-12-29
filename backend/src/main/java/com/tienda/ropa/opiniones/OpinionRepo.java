package com.tienda.ropa.opiniones;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OpinionRepo extends JpaRepository<Opinion, Long> {

    List<Opinion> findByEstadoOrderByCreadoEnDesc(String estado);

    List<Opinion> findByEstadoAndProductoIdOrderByCreadoEnDesc(String estado, int productoId);

    List<Opinion> findAllByOrderByCreadoEnDesc();

    boolean existsByUsuarioIdAndProductoId(Long usuarioId, int productoId);

    long countByUsuarioIdAndEstado(Long usuarioId, String estado);

    @Query("select o.id from Opinion o where o.usuarioId = :uid")
    List<Long> idsDeUsuario(@Param("uid") Long uid);

    @Modifying
    @Query("delete from Opinion o where o.usuarioId = :uid")
    void borrarDeUsuario(@Param("uid") Long uid);
}
