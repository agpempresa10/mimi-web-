package com.tienda.ropa.cuenta;

import com.tienda.ropa.cuenta.Dtos.*;
import com.tienda.ropa.catalogo.CatalogoController;
import com.tienda.ropa.opiniones.OpinionController;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.bind.MissingServletRequestParameterException;

/**
 * API de cuentas. Las rutas de /api/cuenta necesitan la cabecera
 * {@code Authorization: Bearer <token>} que se recibe al iniciar sesión.
 */
@RestController
@RequestMapping("/api")
public class CuentaController {

    private static final String AUTH = "Authorization";

    private final CuentaService cuenta;
    private final PedidoClienteService pedidos;

    public CuentaController(CuentaService cuenta, PedidoClienteService pedidos) {
        this.cuenta = cuenta;
        this.pedidos = pedidos;
    }

    // ----- públicas -----

    @PostMapping("/auth/registro")
    public SesionDto registro(@Valid @RequestBody RegistroRequest r) {
        return cuenta.registro(r);
    }

    @PostMapping("/auth/login")
    public SesionDto login(@Valid @RequestBody LoginRequest r) {
        return cuenta.login(r);
    }

    @PostMapping("/auth/recuperar")
    public Map<String, String> recuperar(@Valid @RequestBody RecuperarRequest r) {
        cuenta.recuperar(r);
        return Map.of("mensaje", "Si existe una cuenta con ese email, te hemos enviado un enlace para cambiar la contraseña.");
    }

    @PostMapping("/auth/restablecer")
    public Map<String, String> restablecer(@Valid @RequestBody RestablecerRequest r) {
        cuenta.restablecer(r);
        return Map.of("mensaje", "Contraseña cambiada. Ya puedes iniciar sesión.");
    }

    // ----- con sesión -----

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(@RequestHeader(value = AUTH, required = false) String auth) {
        cuenta.logout(auth);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/cuenta")
    public UsuarioDto perfil(@RequestHeader(value = AUTH, required = false) String auth) {
        return cuenta.perfil(cuenta.exigir(auth));
    }

    @PutMapping("/cuenta")
    public UsuarioDto actualizar(@RequestHeader(value = AUTH, required = false) String auth,
                                 @Valid @RequestBody PerfilRequest r) {
        return cuenta.actualizarPerfil(cuenta.exigir(auth), r);
    }

    @PutMapping("/cuenta/password")
    public SesionDto cambiarPassword(@RequestHeader(value = AUTH, required = false) String auth,
                                     @Valid @RequestBody CambioPasswordRequest r) {
        return cuenta.cambiarPassword(cuenta.exigir(auth), r);
    }

    @PostMapping("/cuenta/baja")
    public ResponseEntity<Void> baja(@RequestHeader(value = AUTH, required = false) String auth,
                                     @Valid @RequestBody BajaRequest r) {
        cuenta.darDeBaja(cuenta.exigir(auth), r);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/cuenta/direcciones")
    public List<DireccionDto> direcciones(@RequestHeader(value = AUTH, required = false) String auth) {
        return cuenta.direcciones(cuenta.exigir(auth));
    }

    @PostMapping("/cuenta/direcciones")
    public DireccionDto crearDireccion(@RequestHeader(value = AUTH, required = false) String auth,
                                       @Valid @RequestBody DireccionRequest r) {
        return cuenta.crearDireccion(cuenta.exigir(auth), r);
    }

    @PutMapping("/cuenta/direcciones/{id}")
    public DireccionDto actualizarDireccion(@RequestHeader(value = AUTH, required = false) String auth,
                                            @PathVariable Long id, @Valid @RequestBody DireccionRequest r) {
        return cuenta.actualizarDireccion(cuenta.exigir(auth), id, r);
    }

    @DeleteMapping("/cuenta/direcciones/{id}")
    public ResponseEntity<Void> borrarDireccion(@RequestHeader(value = AUTH, required = false) String auth,
                                                @PathVariable Long id) {
        cuenta.borrarDireccion(cuenta.exigir(auth), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/cuenta/pedidos")
    public List<PedidoDto> misPedidos(@RequestHeader(value = AUTH, required = false) String auth) {
        return pedidos.deUsuario(cuenta.exigir(auth).getId());
    }

    // ----- errores (solo de este controlador) -----

    @RestControllerAdvice(assignableTypes = {CuentaController.class, AdminController.class, OpinionController.class, CatalogoController.class, com.tienda.ropa.catalogo.PortadaController.class, com.tienda.ropa.catalogo.AjustesController.class})
    static class Errores {

        @ExceptionHandler(ApiException.class)
        ResponseEntity<Map<String, String>> api(ApiException e) {
            return ResponseEntity.status(e.estado()).body(Map.of("error", e.getMessage()));
        }

        @ExceptionHandler(MethodArgumentNotValidException.class)
        ResponseEntity<Map<String, String>> invalido(MethodArgumentNotValidException e) {
            String msg = e.getBindingResult().getFieldErrors().stream().findFirst()
                    .map(f -> f.getDefaultMessage()).orElse("Revisa los datos.");
            return ResponseEntity.badRequest().body(Map.of("error", msg));
        }

        @ExceptionHandler(MaxUploadSizeExceededException.class)
        ResponseEntity<Map<String, String>> grande(MaxUploadSizeExceededException e) {
            return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(Map.of("error", "Las fotos pesan demasiado. Prueba con menos fotos o más pequeñas."));
        }

        @ExceptionHandler({MissingServletRequestParameterException.class, MissingServletRequestPartException.class})
        ResponseEntity<Map<String, String>> faltan(Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Revisa los datos."));
        }

        @ExceptionHandler(HttpMessageNotReadableException.class)
        ResponseEntity<Map<String, String>> ilegible(HttpMessageNotReadableException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Revisa los datos."));
        }
    }
}
