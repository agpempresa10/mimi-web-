package com.tienda.ropa.cuenta;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DireccionRepo extends JpaRepository<Direccion, Long> {
    List<Direccion> findByUsuarioIdOrderByPrincipalDescIdAsc(Long usuarioId);

    Optional<Direccion> findByIdAndUsuarioId(Long id, Long usuarioId);

    long countByUsuarioId(Long usuarioId);

    @Modifying
    @Query("delete from Direccion d where d.usuario.id = :uid")
    void borrarDeUsuario(@Param("uid") Long uid);
}

