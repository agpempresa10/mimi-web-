package com.tienda.ropa;

import java.math.BigDecimal;

/**
 * Estado de un pago para la página de confirmación.
 * estado: "pagado", "pendiente" (pagos que tardan en confirmarse) o "cancelado".
 */
public record EstadoPago(String referencia, String estado, String email, BigDecimal total, boolean demo) {}
