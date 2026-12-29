package com.tienda.ropa.cuenta;

import com.tienda.ropa.Pedido;
import com.tienda.ropa.cuenta.Dtos.LineaDto;
import com.tienda.ropa.cuenta.Dtos.PedidoDto;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Guarda los pedidos para poder enseñarlos en "Mis pedidos". */
@Service
public class PedidoClienteService {

    private static final Logger log = LoggerFactory.getLogger(PedidoClienteService.class);

    private final PedidoClienteRepo repo;

    public PedidoClienteService(PedidoClienteRepo repo) {
        this.repo = repo;
    }

    /** Guarda el pedido; {@code usuario} puede ser null (compra sin cuenta). */
    @Transactional
    public void guardar(Pedido pedido, Usuario usuario, String estado) {
        PedidoCliente p = new PedidoCliente();
        p.setReferencia(pedido.referencia());
        p.setUsuario(usuario);
        p.setEstado(estado);
        p.setSubtotal(pedido.subtotal());
        p.setEnvio(pedido.envio());
        p.setTotal(pedido.total());
        for (Pedido.Linea l : pedido.lineas()) {
            p.getLineas().add(new PedidoCliente.Linea(l.producto().id(), l.producto().nombre(), l.color(),
                    l.talla(), l.cantidad(), l.precioUnidad(), l.producto().imagen()));
        }
        repo.save(p);
    }

    @Transactional
    public void marcarPagado(String referencia) {
        repo.findByReferencia(referencia).ifPresentOrElse(p -> {
            p.setEstado("pagado");
            repo.save(p);
        }, () -> log.debug("Pago de un pedido que no está guardado: {}", referencia));
    }

    /** Si el pedido seguía pendiente de pago, lo marca como cancelado y devuelve sus líneas (para reponer las unidades). */
    @Transactional
    public List<PedidoCliente.Linea> cancelarPendiente(String referencia) {
        return repo.findByReferencia(referencia)
                .filter(p -> "pendiente".equals(p.getEstado()))
                .map(p -> {
                    p.setEstado("cancelado");
                    repo.save(p);
                    return List.copyOf(p.getLineas());
                })
                .orElse(List.of());
    }

    @Transactional(readOnly = true)
    public List<PedidoDto> deUsuario(Long usuarioId) {
        return repo.findByUsuarioIdOrderByCreadoEnDesc(usuarioId).stream()
                .map(p -> new PedidoDto(p.getReferencia(), p.getCreadoEn(), p.getEstado(), p.getSubtotal(),
                        p.getEnvio(), p.getTotal(),
                        p.getLineas().stream().map(l -> new LineaDto(l.getProductoId(), l.getNombre(), l.getColor(),
                                l.getTalla(), l.getCantidad(), l.getPrecioUnidad(), l.getImagen())).toList()))
                .toList();
    }
}
