package com.tienda.ropa.cuenta;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Datos que entran y salen de la API de cuentas. */
public final class Dtos {

    private Dtos() {}

    public record RegistroRequest(
            @NotBlank(message = "Escribe tu nombre.") @Size(max = 80, message = "El nombre es demasiado largo.") String nombre,
            @Size(max = 120, message = "Los apellidos son demasiado largos.") String apellidos,
            @NotBlank(message = "Escribe tu email.") @Email(message = "El email no es válido.") @Size(max = 160) String email,
            @NotBlank(message = "Escribe una contraseña.") @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres.") String password,
            @Size(max = 30, message = "El teléfono es demasiado largo.") String telefono,
            boolean marketing,
            @AssertTrue(message = "Debes aceptar la política de privacidad.") boolean aceptaPrivacidad) {}

    public record LoginRequest(
            @NotBlank(message = "Escribe tu email.") @Size(max = 160) String email,
            @NotBlank(message = "Escribe tu contraseña.") @Size(max = 72) String password) {}

    public record PerfilRequest(
            @NotBlank(message = "Escribe tu nombre.") @Size(max = 80, message = "El nombre es demasiado largo.") String nombre,
            @Size(max = 120, message = "Los apellidos son demasiado largos.") String apellidos,
            @Size(max = 30, message = "El teléfono es demasiado largo.") String telefono,
            boolean marketing) {}

    public record CambioPasswordRequest(
            @NotBlank(message = "Escribe tu contraseña actual.") @Size(max = 72) String actual,
            @NotBlank(message = "Escribe la nueva contraseña.") @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres.") String nueva) {}

    public record BajaRequest(@NotBlank(message = "Escribe tu contraseña para confirmar.") @Size(max = 72) String password) {}

    public record RecuperarRequest(@NotBlank(message = "Escribe tu email.") @Size(max = 160) String email) {}

    public record RestablecerRequest(
            @NotBlank @Size(max = 100) String token,
            @NotBlank(message = "Escribe la nueva contraseña.") @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres.") String password) {}

    public record DireccionRequest(
            @NotBlank(message = "Escribe quién recibe el pedido.") @Size(max = 120) String nombre,
            @NotBlank(message = "Escribe la dirección.") @Size(max = 200) String direccion,
            @NotBlank(message = "Escribe el código postal.") @Pattern(regexp = "\\d{5}", message = "El código postal debe tener 5 cifras.") String cp,
            @NotBlank(message = "Escribe la ciudad.") @Size(max = 80) String ciudad,
            @NotBlank(message = "Escribe la provincia.") @Size(max = 80) String provincia,
            @Size(max = 30, message = "El teléfono es demasiado largo.") String telefono,
            boolean principal) {}

    public record CambioRolRequest(@NotBlank @Pattern(regexp = "CLIENTA|ADMIN", message = "Rol no válido.") String rol) {}

    public record EstadoPedidoRequest(
            @NotBlank @Pattern(regexp = "pendiente|pagado|enviado|entregado|cancelado", message = "Estado no válido.") String estado) {}

    // ----- respuestas -----

    public record ResumenDto(long usuarios, long usuariasNuevasSemana, long pedidos, long pedidosPorEnviar, BigDecimal ventas) {}

    public record UsuarioAdminDto(Long id, String nombre, String apellidos, String email, String telefono,
                                  boolean marketing, String rol, Instant creadoEn, long pedidos) {}

    public record PedidoAdminDto(String referencia, Instant fecha, String estado, BigDecimal subtotal, BigDecimal envio,
                                 BigDecimal total, String clienteNombre, String clienteEmail, List<LineaDto> lineas) {}

    public record UsuarioDto(Long id, String nombre, String apellidos, String email, String telefono,
                             boolean marketing, String rol, Instant creadoEn) {}

    public record SesionDto(String token, UsuarioDto usuario) {}

    public record DireccionDto(Long id, String nombre, String direccion, String cp, String ciudad,
                               String provincia, String telefono, boolean principal) {}

    public record LineaDto(int productoId, String nombre, String color, String talla, int cantidad,
                           BigDecimal precioUnidad, String imagen) {}

    public record PedidoDto(String referencia, Instant fecha, String estado, BigDecimal subtotal,
                            BigDecimal envio, BigDecimal total, List<LineaDto> lineas) {}
}
