package com.tienda.ropa.catalogo;

import com.tienda.ropa.cuenta.CuentaService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Fotos públicas de las prendas y gestión de prendas (solo administración). */
@RestController
@RequestMapping("/api")
public class CatalogoController {

    private static final String AUTH = "Authorization";

    private final CuentaService cuenta;
    private final CatalogoService catalogo;

    public CatalogoController(CuentaService cuenta, CatalogoService catalogo) {
        this.cuenta = cuenta;
        this.catalogo = catalogo;
    }

    @GetMapping("/productos/fotos/{id}")
    public ResponseEntity<byte[]> foto(@PathVariable long id) {
        FotoProducto f = catalogo.foto(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.getTipo()))
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic())
                .body(f.getDatos());
    }

    @GetMapping("/subfiltros")
    public List<CatalogoDtos.SubfiltroDto> subfiltros() {
        return catalogo.listarSubfiltros();
    }

    @PostMapping("/admin/subfiltros")
    public ResponseEntity<Void> anadirSubfiltro(@RequestHeader(value = AUTH, required = false) String auth,
                                                @RequestBody CatalogoDtos.SubfiltroForm form) {
        cuenta.exigirAdmin(auth);
        catalogo.anadirSubfiltro(form);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/subfiltros/{id}")
    public ResponseEntity<Void> quitarSubfiltro(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable long id) {
        cuenta.exigirAdmin(auth);
        catalogo.quitarSubfiltro(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/productos")
    public List<CatalogoDtos.ProductoAdmin> listar(@RequestHeader(value = AUTH, required = false) String auth) {
        cuenta.exigirAdmin(auth);
        return catalogo.listarAdmin();
    }

    @PostMapping("/admin/productos")
    public Map<String, Integer> crear(@RequestHeader(value = AUTH, required = false) String auth,
                                      @RequestBody CatalogoDtos.ProductoForm form) {
        cuenta.exigirAdmin(auth);
        return Map.of("id", catalogo.crear(form));
    }

    @PutMapping("/admin/productos/{id}")
    public ResponseEntity<Void> actualizar(@RequestHeader(value = AUTH, required = false) String auth,
                                           @PathVariable int id, @RequestBody CatalogoDtos.ProductoForm form) {
        cuenta.exigirAdmin(auth);
        catalogo.actualizar(id, form);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/productos/{id}")
    public ResponseEntity<Void> eliminar(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable int id) {
        cuenta.exigirAdmin(auth);
        catalogo.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/admin/productos/{id}/fotos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> subirFotos(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable int id,
                                           @RequestParam(value = "fotos", required = false) List<MultipartFile> fotos) {
        cuenta.exigirAdmin(auth);
        catalogo.anadirFotos(id, fotos);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/productos/{id}/fotos/{fotoId}")
    public ResponseEntity<Void> borrarFoto(@RequestHeader(value = AUTH, required = false) String auth,
                                           @PathVariable int id, @PathVariable long fotoId) {
        cuenta.exigirAdmin(auth);
        catalogo.borrarFoto(id, fotoId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/admin/productos/{id}/fotos/{fotoId}/principal")
    public ResponseEntity<Void> principal(@RequestHeader(value = AUTH, required = false) String auth,
                                          @PathVariable int id, @PathVariable long fotoId) {
        cuenta.exigirAdmin(auth);
        catalogo.fotoPrincipal(id, fotoId);
        return ResponseEntity.noContent().build();
    }
}
