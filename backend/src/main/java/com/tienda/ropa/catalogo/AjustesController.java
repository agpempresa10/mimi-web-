package com.tienda.ropa.catalogo;

import com.tienda.ropa.cuenta.ApiException;
import com.tienda.ropa.cuenta.CuentaService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Ajustes de la web: el número del cartel "Descuentos hasta X%". */
@RestController
@RequestMapping("/api")
public class AjustesController {

    private static final String AUTH = "Authorization";
    private static final String DESCUENTO = "descuento_max";
    private static final int POR_DEFECTO = 20;

    public record Ajustes(int descuentoMax) {}

    private final CuentaService cuenta;
    private final AjusteWebRepo repo;

    public AjustesController(CuentaService cuenta, AjusteWebRepo repo) {
        this.cuenta = cuenta;
        this.repo = repo;
    }

    @GetMapping("/ajustes")
    @Transactional(readOnly = true)
    public Ajustes ajustes() {
        int n = repo.findById(DESCUENTO).map(a -> {
            try { return Integer.parseInt(a.getValor()); } catch (NumberFormatException e) { return POR_DEFECTO; }
        }).orElse(POR_DEFECTO);
        return new Ajustes(n);
    }

    @PutMapping("/admin/ajustes/descuento/{numero}")
    @Transactional
    public ResponseEntity<Void> descuento(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable int numero) {
        cuenta.exigirAdmin(auth);
        if (numero < 1 || numero > 90) throw new ApiException(HttpStatus.BAD_REQUEST, "Pon un número entre 1 y 90.");
        repo.save(new AjusteWeb(DESCUENTO, String.valueOf(numero)));
        return ResponseEntity.noContent().build();
    }
}
