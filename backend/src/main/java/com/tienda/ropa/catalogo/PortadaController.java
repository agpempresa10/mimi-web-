package com.tienda.ropa.catalogo;

import com.tienda.ropa.cuenta.ApiException;
import com.tienda.ropa.cuenta.CuentaService;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Fotos de la portada de la home: públicas para verlas, solo administración para cambiarlas. */
@RestController
@RequestMapping("/api")
public class PortadaController {

    private static final String AUTH = "Authorization";

    public record PortadaDto(int posicion, long version) {}

    public record PortadaInfo(String modo, List<PortadaDto> fotos) {}

    private final CuentaService cuenta;
    private final PortadaFotoRepo repo;
    private final PortadaAjusteRepo ajuste;

    public PortadaController(CuentaService cuenta, PortadaFotoRepo repo, PortadaAjusteRepo ajuste) {
        this.cuenta = cuenta;
        this.repo = repo;
        this.ajuste = ajuste;
    }

    @GetMapping("/portada")
    @Transactional(readOnly = true)
    public PortadaInfo lista() {
        String modo = ajuste.findById(1).map(PortadaAjuste::getModo).orElse("dos");
        return new PortadaInfo(modo, repo.findAll().stream().map(f -> new PortadaDto(f.getPosicion(), f.getVersion())).toList());
    }

    @PutMapping("/admin/portada/modo/{modo}")
    @Transactional
    public ResponseEntity<Void> cambiarModo(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable String modo) {
        cuenta.exigirAdmin(auth);
        if (!modo.equals("una") && !modo.equals("dos")) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige una o dos fotos.");
        ajuste.save(new PortadaAjuste(modo));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/portada/{posicion}/foto")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> foto(@PathVariable int posicion) {
        PortadaFoto f = repo.findById(posicion).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No hay foto."));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.getTipo()))
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(f.getDatos());
    }

    @PutMapping("/admin/portada/{posicion}")
    @Transactional
    public ResponseEntity<Void> cambiar(@RequestHeader(value = AUTH, required = false) String auth,
                                        @PathVariable int posicion, @RequestParam("foto") MultipartFile archivo) {
        cuenta.exigirAdmin(auth);
        if (posicion < 1 || posicion > 30) throw new ApiException(HttpStatus.BAD_REQUEST, "Esa foto no existe.");
        if (archivo == null || archivo.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige una foto.");
        byte[] bytes;
        try {
            bytes = archivo.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No se ha podido leer la foto.");
        }
        if (bytes.length > FotoProducto.MAX_BYTES) throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "La foto debe pesar menos de 1 MB.");
        String tipo = CatalogoService.tipoImagen(bytes);
        if (tipo == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Solo se admiten fotos JPG, PNG o WebP.");
        repo.save(new PortadaFoto(posicion, tipo, bytes, System.currentTimeMillis()));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/admin/portada/{posicion}")
    @Transactional
    public ResponseEntity<Void> restaurar(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable int posicion) {
        cuenta.exigirAdmin(auth);
        if (repo.existsById(posicion)) repo.deleteById(posicion);
        return ResponseEntity.noContent().build();
    }
}
