package com.tienda.ropa.cuenta;

import com.tienda.ropa.cuenta.Dtos.*;
import com.tienda.ropa.opiniones.OpinionService;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Gestión de usuarias y pedidos para el panel de administración. */
@Service
public class AdminService {

    /** Estados de pedido que cuentan como venta. */
    private static final Set<String> VENDIDO = Set.of("pagado", "enviado", "entregado");

    private final UsuarioRepo usuarios;
    private final DireccionRepo direcciones;
    private final TokenRepo tokens;
    private final PedidoClienteRepo pedidos;
    private final OpinionService opiniones;

    public AdminService(UsuarioRepo usuarios, DireccionRepo direcciones, TokenRepo tokens, PedidoClienteRepo pedidos,
                        OpinionService opiniones) {
        this.usuarios = usuarios;
        this.direcciones = direcciones;
        this.tokens = tokens;
        this.pedidos = pedidos;
        this.opiniones = opiniones;
    }

    @Transactional(readOnly = true)
    public ResumenDto resumen() {
        Instant hace7 = Instant.now().minus(Duration.ofDays(7));
        List<Usuario> us = usuarios.findAll();
        List<PedidoCliente> ps = pedidos.findAll();
        BigDecimal ventas = ps.stream().filter(p -> VENDIDO.contains(p.getEstado()))
                .map(PedidoCliente::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ResumenDto(us.size(), us.stream().filter(u -> u.getCreadoEn().isAfter(hace7)).count(), ps.size(),
                ps.stream().filter(p -> "pagado".equals(p.getEstado())).count(), ventas);
    }

    @Transactional(readOnly = true)
    public List<UsuarioAdminDto> usuarios(String q) {
        String filtro = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return usuarios.findAllByOrderByCreadoEnDesc().stream()
                .filter(u -> filtro.isEmpty()
                        || u.getEmail().contains(filtro)
                        || (u.getNombre() + " " + (u.getApellidos() == null ? "" : u.getApellidos())).toLowerCase(Locale.ROOT).contains(filtro))
                .map(u -> new UsuarioAdminDto(u.getId(), u.getNombre(), u.getApellidos(), u.getEmail(), u.getTelefono(),
                        u.isMarketing(), u.getRol(), u.getCreadoEn(), pedidos.countByUsuarioId(u.getId())))
                .toList();
    }

    @Transactional
    public void cambiarRol(Usuario admin, Long id, String rol) {
        if (admin.getId().equals(id)) throw new ApiException(HttpStatus.BAD_REQUEST, "No puedes cambiar tu propio rol.");
        Usuario u = usuarios.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe esa cuenta."));
        u.setRol(rol);
        usuarios.save(u);
    }

    /** Borra la cuenta; sus pedidos se conservan sin vínculo a la clienta. */
    @Transactional
    public void eliminarUsuario(Usuario admin, Long id) {
        if (admin.getId().equals(id)) throw new ApiException(HttpStatus.BAD_REQUEST, "No puedes eliminar tu propia cuenta desde aquí.");
        Usuario u = usuarios.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe esa cuenta."));
        direcciones.borrarDeUsuario(id);
        pedidos.desvincular(id);
        opiniones.borrarDeUsuario(id);
        tokens.borrarDeUsuario(id);
        usuarios.delete(u);
    }

    @Transactional(readOnly = true)
    public List<PedidoAdminDto> pedidos() {
        return pedidos.findAllByOrderByCreadoEnDesc().stream().map(p -> {
            Usuario c = p.getUsuario();
            String nombre = c == null ? null : (c.getNombre() + (c.getApellidos() == null ? "" : " " + c.getApellidos()));
            return new PedidoAdminDto(p.getReferencia(), p.getCreadoEn(), p.getEstado(), p.getSubtotal(), p.getEnvio(),
                    p.getTotal(), nombre, c == null ? null : c.getEmail(),
                    p.getLineas().stream().map(l -> new LineaDto(l.getProductoId(), l.getNombre(), l.getColor(), l.getTalla(),
                            l.getCantidad(), l.getPrecioUnidad(), l.getImagen())).toList());
        }).toList();
    }

    @Transactional
    public void cambiarEstado(String referencia, String estado) {
        PedidoCliente p = pedidos.findByReferencia(referencia)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe ese pedido."));
        p.setEstado(estado);
        pedidos.save(p);
    }
}
