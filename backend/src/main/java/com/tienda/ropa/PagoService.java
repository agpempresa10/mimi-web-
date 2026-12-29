package com.tienda.ropa;

import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.StripeObject;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.net.Webhook;
import com.stripe.param.checkout.SessionCreateParams;
import com.stripe.param.checkout.SessionCreateParams.ShippingOption.ShippingRateData;
import com.stripe.param.checkout.SessionCreateParams.ShippingOption.ShippingRateData.DeliveryEstimate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.tienda.ropa.catalogo.CatalogoService;
import com.tienda.ropa.cuenta.PedidoCliente;
import com.tienda.ropa.cuenta.PedidoClienteService;
import com.tienda.ropa.cuenta.Usuario;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Pasarela de pago con Stripe Checkout: tarjeta, Apple Pay, Google Pay y los métodos
 * que actives en el panel de Stripe (Klarna, PayPal, etc.). La página de pago es la de
 * Stripe, así que los datos de tarjeta nunca pasan por nuestro servidor.
 *
 * <p>Si no hay clave de Stripe configurada, funciona en <b>modo demo</b>: simula el pago
 * para poder probar la tienda de principio a fin sin cobrar nada.
 */
@Service
public class PagoService {

    private static final Logger log = LoggerFactory.getLogger(PagoService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String PREFIJO_DEMO = "demo_";
    private static final int MAX_PEDIDOS_DEMO = 500;

    private final TiendaProperties tienda;
    private final CatalogoService catalogo;
    private final String claveSecreta;
    private final String secretoWebhook;
    /** Guarda los pedidos para "Mis pedidos" (opcional: en las pruebas unitarias puede no haberlo). */
    private PedidoClienteService pedidosCliente;

    /** Pedidos simulados del modo demo (solo en memoria, se borran los más antiguos). */
    private final Map<String, EstadoPago> pedidosDemo = Collections.synchronizedMap(
            new LinkedHashMap<>() {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, EstadoPago> eldest) {
                    return size() > MAX_PEDIDOS_DEMO;
                }
            });

    public PagoService(TiendaProperties tienda, CatalogoService catalogo,
                       @Value("${stripe.secret-key:}") String claveSecreta,
                       @Value("${stripe.webhook-secret:}") String secretoWebhook) {
        this.tienda = tienda;
        this.catalogo = catalogo;
        this.claveSecreta = claveSecreta == null ? "" : claveSecreta.trim();
        this.secretoWebhook = secretoWebhook == null ? "" : secretoWebhook.trim();
        if (modoDemo()) {
            log.warn("Stripe no está configurado (STRIPE_SECRET_KEY): los pagos funcionan en MODO DEMO y no se cobra nada.");
        } else if (this.claveSecreta.startsWith("sk_test_")) {
            log.info("Stripe en modo de pruebas (sk_test_).");
        }
    }

    @Autowired(required = false)
    void setPedidosCliente(PedidoClienteService pedidosCliente) {
        this.pedidosCliente = pedidosCliente;
    }

    public boolean modoDemo() {
        return claveSecreta.isEmpty();
    }

    /** Valida el carrito contra el catálogo y calcula los importes. */
    public Pedido construirPedido(PedidoRequest req) {
        List<Pedido.Linea> lineas = new ArrayList<>();
        // Unidades pedidas por color y talla (sumando líneas repetidas) para no vender más de lo que hay
        Map<String, Integer> unidades = new HashMap<>();
        for (PedidoRequest.Linea l : req.lineas()) {
            Producto p = catalogo.buscar(l.productoId())
                    .orElseThrow(() -> new PedidoInvalidoException("Hay un producto en tu carrito que ya no está disponible."));
            if (!p.tallas().contains(l.talla())) {
                throw new PedidoInvalidoException("La talla " + l.talla() + " de «" + p.nombre() + "» ya no está disponible.");
            }
            boolean colorValido = p.colores().stream().anyMatch(c -> c.nombre().equals(l.color()));
            if (!colorValido) {
                throw new PedidoInvalidoException("El color " + l.color() + " de «" + p.nombre() + "» ya no está disponible.");
            }
            Producto.Variante v = p.variantes().stream()
                    .filter(x -> x.color().equals(l.color()) && x.talla().equals(l.talla()))
                    .findFirst()
                    .orElseThrow(() -> new PedidoInvalidoException("«" + p.nombre() + "» no está disponible en " + l.color() + ", talla " + l.talla() + "."));
            int pedidas = unidades.merge(p.id() + "|" + l.color() + "|" + l.talla(), l.cantidad(), Integer::sum);
            if (v.unidades() <= 0) {
                throw new PedidoInvalidoException("«" + p.nombre() + "» (" + l.color() + ", talla " + l.talla() + ") está agotado.");
            }
            if (pedidas > v.unidades()) {
                throw new PedidoInvalidoException("Solo quedan " + v.unidades() + (v.unidades() == 1 ? " unidad" : " unidades")
                        + " de «" + p.nombre() + "» (" + l.color() + ", talla " + l.talla() + "). Ajusta la cantidad en tu bolsa.");
            }
            lineas.add(new Pedido.Linea(p, l.talla(), l.color(), l.cantidad(), euros(p.precio())));
        }
        BigDecimal subtotal = lineas.stream().map(Pedido.Linea::importe).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal envio = tienda.envioPara(subtotal).setScale(2, RoundingMode.HALF_UP);
        return new Pedido(nuevaReferencia(), List.copyOf(lineas), subtotal, envio, subtotal.add(envio));
    }

    /** Crea la sesión de pago y devuelve la URL a la que hay que mandar al cliente. */
    public String iniciarPago(Pedido pedido) {
        return iniciarPago(pedido, null);
    }

    /** Igual que {@link #iniciarPago(Pedido)}, pero si hay clienta con sesión el pedido queda en su cuenta. */
    public String iniciarPago(Pedido pedido, Usuario usuario) {
        if (modoDemo()) {
            descontarStock(pedido);
            String id = PREFIJO_DEMO + pedido.referencia();
            pedidosDemo.put(id, new EstadoPago(pedido.referencia(), "pagado", null, pedido.total(), true));
            guardarPedido(pedido, usuario, "pagado");
            log.info("[DEMO] Pedido {} simulado por {} € · {}", pedido.referencia(), pedido.total(), resumen(pedido));
            return base() + "/pedido/confirmado?session_id=" + id;
        }
        descontarStock(pedido);
        try {
            Session sesion = Session.create(parametros(pedido, usuario == null ? null : usuario.getEmail()), opciones(pedido.referencia()));
            log.info("Sesión de pago {} creada para el pedido {} ({} €)", sesion.getId(), pedido.referencia(), pedido.total());
            guardarPedido(pedido, usuario, "pendiente");
            return sesion.getUrl();
        } catch (StripeException e) {
            reponerStock(pedido);
            log.error("Stripe ha rechazado la creación del pago: {}", e.getMessage());
            throw new PagoNoDisponibleException(
                    "No hemos podido conectar con la pasarela de pago. Inténtalo de nuevo en unos minutos.", e);
        }
    }

    /** Estado de un pago para mostrarlo en la página de confirmación. */
    public Optional<EstadoPago> consultar(String sessionId) {
        if (sessionId.startsWith(PREFIJO_DEMO)) {
            return Optional.ofNullable(pedidosDemo.get(sessionId));
        }
        if (modoDemo() || !sessionId.matches("cs_(test|live)_[A-Za-z0-9]{10,200}")) {
            return Optional.empty();
        }
        try {
            Session s = Session.retrieve(sessionId, RequestOptions.builder().setApiKey(claveSecreta).build());
            return Optional.of(aEstado(s));
        } catch (StripeException e) {
            log.warn("No se pudo consultar la sesión {}: {}", sessionId, e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Notificaciones de Stripe (webhook). Es la confirmación fiable del pago:
     * llega aunque el cliente cierre el navegador antes de volver a la tienda.
     */
    public void procesarWebhook(String payload, String firma) {
        if (secretoWebhook.isEmpty()) {
            throw new IllegalStateException("Falta stripe.webhook-secret (STRIPE_WEBHOOK_SECRET)");
        }
        Event evento;
        try {
            evento = Webhook.constructEvent(payload, firma, secretoWebhook);
        } catch (SignatureVerificationException | RuntimeException e) {
            throw new IllegalArgumentException("Firma de Stripe no válida", e);
        }
        Optional<StripeObject> objeto = evento.getDataObjectDeserializer().getObject();
        if (objeto.isEmpty() || !(objeto.get() instanceof Session s)) {
            return;
        }
        switch (evento.getType()) {
            case "checkout.session.completed", "checkout.session.async_payment_succeeded" -> {
                if ("paid".equals(s.getPaymentStatus())) {
                    EstadoPago e = aEstado(s);
                    String resumen = s.getMetadata() == null ? "" : s.getMetadata().getOrDefault("resumen", "");
                    log.info("PEDIDO PAGADO {} · {} € · {} · {}", e.referencia(), e.total(), e.email(), resumen);
                    if (pedidosCliente != null) {
                        try {
                            pedidosCliente.marcarPagado(e.referencia());
                        } catch (RuntimeException ex) {
                            log.error("No se pudo marcar el pedido {} como pagado: {}", e.referencia(), ex.getMessage());
                        }
                    }
                } else {
                    log.info("Pedido {} pendiente de confirmar el pago", s.getClientReferenceId());
                }
            }
            case "checkout.session.expired" -> {
                if (pedidosCliente != null) {
                    try {
                        for (PedidoCliente.Linea l : pedidosCliente.cancelarPendiente(s.getClientReferenceId())) {
                            catalogo.reponer(l.getProductoId(), l.getColor(), l.getTalla(), l.getCantidad());
                        }
                    } catch (RuntimeException ex) {
                        log.error("No se pudieron devolver las unidades del pedido {}: {}", s.getClientReferenceId(), ex.getMessage());
                    }
                }
            }
            case "checkout.session.async_payment_failed" ->
                    log.warn("Ha fallado el pago del pedido {}", s.getClientReferenceId());
            default -> log.debug("Evento de Stripe ignorado: {}", evento.getType());
        }
    }

    /** Reserva las unidades del pedido. Si alguna ya no está, devuelve las anteriores y avisa. */
    private void descontarStock(Pedido pedido) {
        List<Pedido.Linea> hechas = new ArrayList<>();
        for (Pedido.Linea l : pedido.lineas()) {
            if (!catalogo.descontar(l.producto().id(), l.color(), l.talla(), l.cantidad())) {
                for (Pedido.Linea h : hechas) catalogo.reponer(h.producto().id(), h.color(), h.talla(), h.cantidad());
                throw new PedidoInvalidoException("«" + l.producto().nombre() + "» (" + l.color() + ", talla " + l.talla()
                        + ") se acaba de agotar. Ajusta tu bolsa.");
            }
            hechas.add(l);
        }
    }

    private void reponerStock(Pedido pedido) {
        for (Pedido.Linea l : pedido.lineas()) catalogo.reponer(l.producto().id(), l.color(), l.talla(), l.cantidad());
    }

    private void guardarPedido(Pedido pedido, Usuario usuario, String estado) {
        if (pedidosCliente == null) return;
        try {
            pedidosCliente.guardar(pedido, usuario, estado);
        } catch (RuntimeException e) {
            // Guardar el historial nunca debe impedir que la clienta pague
            log.error("No se pudo guardar el pedido {} en el historial: {}", pedido.referencia(), e.getMessage());
        }
    }

    private SessionCreateParams parametros(Pedido pedido, String emailCliente) {
        boolean envioGratis = pedido.envio().signum() == 0;
        SessionCreateParams.Builder b = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setLocale(SessionCreateParams.Locale.ES)
                .setClientReferenceId(pedido.referencia())
                .setSuccessUrl(base() + "/pedido/confirmado?session_id={CHECKOUT_SESSION_ID}")
                .setCancelUrl(base() + "/carrito?pago=cancelado")
                .setAllowPromotionCodes(true)
                .setBillingAddressCollection(SessionCreateParams.BillingAddressCollection.AUTO)
                .setShippingAddressCollection(SessionCreateParams.ShippingAddressCollection.builder()
                        .addAllowedCountry(SessionCreateParams.ShippingAddressCollection.AllowedCountry.ES)
                        .build())
                .setPhoneNumberCollection(SessionCreateParams.PhoneNumberCollection.builder().setEnabled(true).build())
                .addShippingOption(SessionCreateParams.ShippingOption.builder()
                        .setShippingRateData(ShippingRateData.builder()
                                .setType(ShippingRateData.Type.FIXED_AMOUNT)
                                .setDisplayName(envioGratis ? "Envío gratis 24/48 h" : "Envío 24/48 h (península)")
                                .setFixedAmount(ShippingRateData.FixedAmount.builder()
                                        .setAmount(centimos(pedido.envio()))
                                        .setCurrency("eur")
                                        .build())
                                .setDeliveryEstimate(DeliveryEstimate.builder()
                                        .setMinimum(DeliveryEstimate.Minimum.builder()
                                                .setUnit(DeliveryEstimate.Minimum.Unit.BUSINESS_DAY).setValue(1L).build())
                                        .setMaximum(DeliveryEstimate.Maximum.builder()
                                                .setUnit(DeliveryEstimate.Maximum.Unit.BUSINESS_DAY).setValue(2L).build())
                                        .build())
                                .build())
                        .build())
                .putMetadata("pedido", pedido.referencia())
                .putMetadata("resumen", recortar(resumen(pedido), 500))
                .setPaymentIntentData(SessionCreateParams.PaymentIntentData.builder()
                        .setDescription("Pedido " + pedido.referencia() + " · " + tienda.nombre())
                        .putMetadata("pedido", pedido.referencia())
                        .build());

        if (emailCliente != null && !emailCliente.isBlank()) {
            b.setCustomerEmail(emailCliente);
        }
        for (Pedido.Linea l : pedido.lineas()) {
            Producto p = l.producto();
            SessionCreateParams.LineItem.PriceData.ProductData.Builder datos =
                    SessionCreateParams.LineItem.PriceData.ProductData.builder()
                            .setName(p.nombre())
                            .setDescription("Color: " + l.color() + " · Talla: " + l.talla())
                            .putMetadata("productoId", String.valueOf(p.id()))
                            .putMetadata("talla", l.talla())
                            .putMetadata("color", l.color());
            // Stripe solo acepta imágenes con URL pública https
            if (p.imagen() != null && base().startsWith("https://")) {
                datos.addImage(base() + p.imagen());
            }
            b.addLineItem(SessionCreateParams.LineItem.builder()
                    .setQuantity((long) l.cantidad())
                    .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                            .setCurrency("eur")
                            .setUnitAmount(centimos(l.precioUnidad()))
                            .setProductData(datos.build())
                            .build())
                    .build());
        }
        return b.build();
    }

    private RequestOptions opciones(String referencia) {
        return RequestOptions.builder().setApiKey(claveSecreta).setIdempotencyKey("pedido-" + referencia).build();
    }

    private EstadoPago aEstado(Session s) {
        String pago = s.getPaymentStatus() == null ? "" : s.getPaymentStatus();
        String estado = switch (pago) {
            case "paid", "no_payment_required" -> "pagado";
            default -> "expired".equals(s.getStatus()) ? "cancelado" : "pendiente";
        };
        String email = s.getCustomerDetails() != null ? s.getCustomerDetails().getEmail() : null;
        BigDecimal total = s.getAmountTotal() == null ? null : BigDecimal.valueOf(s.getAmountTotal()).movePointLeft(2);
        String referencia = s.getClientReferenceId() != null ? s.getClientReferenceId() : s.getId();
        return new EstadoPago(referencia, estado, email, total, false);
    }

    private static String resumen(Pedido pedido) {
        StringBuilder sb = new StringBuilder();
        for (Pedido.Linea l : pedido.lineas()) {
            if (!sb.isEmpty()) sb.append(" | ");
            sb.append(l.cantidad()).append("x ").append(l.producto().nombre())
              .append(" (").append(l.color()).append(", ").append(l.talla()).append(")");
        }
        return sb.toString();
    }

    private String base() {
        String url = tienda.urlPublica();
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private static BigDecimal euros(double precio) {
        return BigDecimal.valueOf(precio).setScale(2, RoundingMode.HALF_UP);
    }

    private static long centimos(BigDecimal euros) {
        return euros.movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValueExact();
    }

    private static String recortar(String texto, int max) {
        return texto.length() <= max ? texto : texto.substring(0, max - 1) + "…";
    }

    /** Referencia legible del pedido, p. ej. MM-261201-7K3Q. */
    private static String nuevaReferencia() {
        String alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder sufijo = new StringBuilder();
        for (int i = 0; i < 4; i++) sufijo.append(alfabeto.charAt(RANDOM.nextInt(alfabeto.length())));
        return "MM-" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyMMdd")) + "-" + sufijo;
    }
}
