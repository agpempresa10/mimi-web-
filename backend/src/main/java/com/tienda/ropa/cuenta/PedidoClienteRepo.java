package com.tienda.ropa.cuenta;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PedidoClienteRepo extends JpaRepository<PedidoCliente, Long> {
    List<PedidoCliente> findByUsuarioIdOrderByCreadoEnDesc(Long usuarioId);

    Optional<PedidoCliente> findByReferencia(String referencia);

    List<PedidoCliente> findAllByOrderByCreadoEnDesc();

    long countByUsuarioId(Long usuarioId);

    /** Al borrar la cuenta el pedido se conserva (contabilidad) pero ya sin datos de la clienta. */
    @Modifying
    @Query("update PedidoCliente p set p.usuario = null where p.usuario.id = :uid")
    void desvincular(@Param("uid") Long uid);
}
