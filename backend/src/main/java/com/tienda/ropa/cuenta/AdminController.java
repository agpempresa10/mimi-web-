package com.tienda.ropa.cuenta;

import com.tienda.ropa.cuenta.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Panel de administración. Solo para cuentas con rol ADMIN. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private static final String AUTH = "Authorization";

    private final CuentaService cuenta;
    private final AdminService admin;

    public AdminController(CuentaService cuenta, AdminService admin) {
        this.cuenta = cuenta;
        this.admin = admin;
    }

    @GetMapping("/resumen")
    public ResumenDto resumen(@RequestHeader(value = AUTH, required = false) String auth) {
        cuenta.exigirAdmin(auth);
        return admin.resumen();
    }

    @GetMapping("/usuarios")
    public List<UsuarioAdminDto> usuarios(@RequestHeader(value = AUTH, required = false) String auth,
                                          @RequestParam(required = false) String q) {
        cuenta.exigirAdmin(auth);
        return admin.usuarios(q);
    }

    @PutMapping("/usuarios/{id}/rol")
    public ResponseEntity<Void> rol(@RequestHeader(value = AUTH, required = false) String auth,
                                    @PathVariable Long id, @Valid @RequestBody CambioRolRequest r) {
        admin.cambiarRol(cuenta.exigirAdmin(auth), id, r.rol());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/usuarios/{id}")
    public ResponseEntity<Void> eliminar(@RequestHeader(value = AUTH, required = false) String auth,
                                         @PathVariable Long id) {
        admin.eliminarUsuario(cuenta.exigirAdmin(auth), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/pedidos")
    public List<PedidoAdminDto> pedidos(@RequestHeader(value = AUTH, required = false) String auth) {
        cuenta.exigirAdmin(auth);
        return admin.pedidos();
    }

    @PutMapping("/pedidos/{referencia}/estado")
    public ResponseEntity<Void> estado(@RequestHeader(value = AUTH, required = false) String auth,
                                       @PathVariable String referencia, @Valid @RequestBody EstadoPedidoRequest r) {
        cuenta.exigirAdmin(auth);
        admin.cambiarEstado(referencia, r.estado());
        return ResponseEntity.noContent().build();
    }
}
