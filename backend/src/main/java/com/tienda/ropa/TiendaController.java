package com.tienda.ropa;

import com.tienda.ropa.catalogo.CatalogoService;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Datos de la tienda y catálogo (ver {@link Catalogo} y application.properties). */
@RestController
@RequestMapping("/api")
public class TiendaController {

    private final TiendaProperties props;
    private final PagoService pagos;
    private final CatalogoService catalogo;

    public TiendaController(TiendaProperties props, PagoService pagos, CatalogoService catalogo) {
        this.props = props;
        this.pagos = pagos;
        this.catalogo = catalogo;
    }

    @GetMapping("/tienda")
    public TiendaInfo tienda() {
        return new TiendaInfo(props.nombre(), props.lema(), props.ciudad(), props.direccion(), props.horario(), props.whatsapp(), props.email(),
                props.telefono(), props.instagram(), props.titular(), props.nif(), props.costeEnvio(),
                props.envioGratisDesde(), Catalogo.CATEGORIAS, pagos.modoDemo());
    }

    @GetMapping("/productos")
    public List<Producto> productos(
            @RequestParam(required = false) String categoria,
            @RequestParam(required = false) Boolean destacados) {
        return catalogo.todos().stream()
                .filter(p -> categoria == null || categoria.isBlank() || p.categoria().equalsIgnoreCase(categoria))
                .filter(p -> destacados == null || !destacados || p.destacado())
                .toList();
    }

    @GetMapping("/productos/{id}")
    public ResponseEntity<Producto> producto(@PathVariable int id) {
        return catalogo.buscar(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    /** Productos de la misma categoría para "También te puede gustar". */
    @GetMapping("/productos/{id}/relacionados")
    public ResponseEntity<List<Producto>> relacionados(@PathVariable int id) {
        return catalogo.buscar(id)
                .map(p -> catalogo.todos().stream()
                        .filter(o -> o.id() != p.id())
                        .sorted(Comparator.comparing((Producto o) -> !o.categoria().equals(p.categoria()))
                                .thenComparing(o -> !o.nuevo()))
                        .limit(4)
                        .toList())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
