package com.tienda.ropa;

import com.tienda.ropa.cuenta.CuentaService;
import jakarta.validation.Valid;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints de la pasarela de pago. */
@RestController
@RequestMapping("/api/pagos")
public class PagoController {

    private static final Logger log = LoggerFactory.getLogger(PagoController.class);

    private final PagoService pagos;
    private final CuentaService cuenta;

    public PagoController(PagoService pagos, CuentaService cuenta) {
        this.pagos = pagos;
        this.cuenta = cuenta;
    }

    /** Crea el pago del carrito y devuelve la URL de la pasarela. */
    @PostMapping("/checkout")
    public Map<String, String> checkout(@Valid @RequestBody PedidoRequest req,
                                        @RequestHeader(name = "Authorization", required = false) String auth) {
        Pedido pedido = pagos.construirPedido(req);
        // Con la sesión iniciada, el pedido queda en "Mis pedidos"; sin ella se puede comprar igual
        var usuario = cuenta.usuarioDe(auth).orElse(null);
        return Map.of("url", pagos.iniciarPago(pedido, usuario), "referencia", pedido.referencia());
    }

    /** Estado del pago para la página "pedido confirmado". */
    @GetMapping("/sesion/{id}")
    public ResponseEntity<EstadoPago> sesion(@PathVariable String id) {
        return pagos.consultar(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    /** Webhook de Stripe: en el panel de Stripe, apúntalo a https://TU-DOMINIO/api/pagos/webhook. */
    @PostMapping("/webhook")
    public ResponseEntity<Void> webhook(@RequestBody String payload,
                                        @RequestHeader(name = "Stripe-Signature", required = false) String firma) {
        try {
            pagos.procesarWebhook(payload, firma);
            return ResponseEntity.ok().build();
        } catch (IllegalArgumentException e) {
            log.warn("Webhook rechazado: {}", e.getMessage());
            return ResponseEntity.badRequest().build();
        } catch (IllegalStateException e) {
            log.error("Webhook sin configurar: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
    }

    @ExceptionHandler(PedidoInvalidoException.class)
    public ResponseEntity<Map<String, String>> pedidoInvalido(PedidoInvalidoException e) {
        return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<Map<String, String>> datosInvalidos(Exception e) {
        return ResponseEntity.badRequest().body(Map.of("error", "Revisa tu carrito: hay datos que no son válidos."));
    }

    @ExceptionHandler(PagoNoDisponibleException.class)
    public ResponseEntity<Map<String, String>> pagoNoDisponible(PagoNoDisponibleException e) {
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("error", e.getMessage()));
    }
}
