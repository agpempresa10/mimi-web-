package com.tienda.ropa.cuenta;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TokenRepo extends JpaRepository<TokenSesion, Long> {
    @Query("select t from TokenSesion t where t.tokenHash = :hash and t.tipo = :tipo")
    Optional<TokenSesion> buscar(@Param("hash") String hash, @Param("tipo") String tipo);

    @Modifying
    @Query("delete from TokenSesion t where t.tokenHash = :hash")
    void borrarPorHash(@Param("hash") String hash);

    @Modifying
    @Query("delete from TokenSesion t where t.usuario.id = :uid")
    void borrarDeUsuario(@Param("uid") Long uid);

    @Modifying
    @Query("delete from TokenSesion t where t.usuario.id = :uid and t.tipo = :tipo")
    void borrarDeUsuarioYTipo(@Param("uid") Long uid, @Param("tipo") String tipo);

    @Modifying
    @Query("delete from TokenSesion t where t.expira < :ahora")
    void borrarCaducados(@Param("ahora") Instant ahora);
}

