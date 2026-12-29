package com.tienda.ropa.opiniones;

import com.tienda.ropa.cuenta.CuentaService;
import com.tienda.ropa.opiniones.OpinionDtos.OpinionAdminDto;
import com.tienda.ropa.opiniones.OpinionDtos.OpinionDto;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Opiniones de clientas. Públicas: GET /api/opiniones y sus fotos (solo aprobadas).
 * Con sesión: POST /api/opiniones. Admin: /api/admin/opiniones.
 */
@RestController
@RequestMapping("/api")
public class OpinionController {

    private static final String AUTH = "Authorization";

    private final CuentaService cuenta;
    private final OpinionService opiniones;

    public OpinionController(CuentaService cuenta, OpinionService opiniones) {
        this.cuenta = cuenta;
        this.opiniones = opiniones;
    }

    @GetMapping("/opiniones")
    public List<OpinionDto> publicas(@RequestParam(required = false) Integer productoId) {
        return opiniones.publicas(productoId);
    }

    @GetMapping("/opiniones/fotos/{id}")
    public ResponseEntity<byte[]> foto(@PathVariable Long id) {
        return enviar(opiniones.foto(id, false), true);
    }

    @PostMapping(value = "/opiniones", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, String> crear(@RequestHeader(value = AUTH, required = false) String auth,
                                     @RequestParam(value = "nombre", required = false) String nombre,
                                     @RequestParam int productoId,
                                     @RequestParam int estrellas,
                                     @RequestParam String texto,
                                     @RequestParam(value = "fotos", required = false) List<MultipartFile> fotos) {
        opiniones.crear(cuenta.exigir(auth), nombre, productoId, estrellas, texto, fotos);
        return Map.of("mensaje", "¡Gracias! Hemos recibido tu opinión. La revisaremos y aparecerá en la web muy pronto.");
    }

    // ----- admin -----

    @PostMapping(value = "/admin/opiniones", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> crearAdmin(@RequestHeader(value = AUTH, required = false) String auth,
                                           @RequestParam String nombre, @RequestParam int productoId,
                                           @RequestParam int estrellas, @RequestParam String texto,
                                           @RequestParam(value = "fotos", required = false) List<MultipartFile> fotos) {
        opiniones.crearComoAdmin(cuenta.exigirAdmin(auth), nombre, productoId, estrellas, texto, fotos);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/opiniones")
    public List<OpinionAdminDto> todas(@RequestHeader(value = AUTH, required = false) String auth) {
        cuenta.exigirAdmin(auth);
        return opiniones.todas();
    }

    @GetMapping("/admin/opiniones/fotos/{id}")
    public ResponseEntity<byte[]> fotoAdmin(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable Long id) {
        cuenta.exigirAdmin(auth);
        return enviar(opiniones.foto(id, true), false);
    }

    @PutMapping("/admin/opiniones/{id}/aprobar")
    public ResponseEntity<Void> aprobar(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable Long id) {
        cuenta.exigirAdmin(auth);
        opiniones.aprobar(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/opiniones/{id}")
    public ResponseEntity<Void> eliminar(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable Long id) {
        cuenta.exigirAdmin(auth);
        opiniones.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    private static ResponseEntity<byte[]> enviar(OpinionFoto f, boolean cache) {
        ResponseEntity.BodyBuilder r = ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.getTipo()))
                .header("X-Content-Type-Options", "nosniff");
        if (cache) r.cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic());
        else r.cacheControl(CacheControl.noStore());
        return r.body(f.getDatos());
    }
}
