package com.tienda.ropa;

import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Datos de la tienda y catálogo. Sin base de datos de momento:
 * para cambiar nombre, textos o productos, edita este archivo.
 */
@RestController
@RequestMapping("/api")
public class TiendaController {

    private static final TiendaInfo TIENDA = new TiendaInfo(
            "MiMi moda y complementos",
            "Moda para todas las tallas",
            "",
            "@mimi_modaycomplementos",
            "",
            0,
            List.of("Ropa", "Conjuntos", "Abrigos y chaquetas", "Calzado", "Bolsos", "MiMi Kids"));

    // "Moda para todas las tallas"
    private static final List<String> TALLAS = List.of("S", "M", "L", "XL", "XXL", "3XL");
    private static final List<String> CALZADO = List.of("36", "37", "38", "39", "40", "41");
    private static final List<String> KIDS = List.of("2", "4", "6", "8", "10", "12");
    private static final List<String> UNICA = List.of("Única");

    private static Producto.Color c(String nombre, String hex) {
        return new Producto.Color(nombre, hex);
    }

    // Fotos: frontend/public/img/productos/<id>.jpg (si no existe, se ve un degradado).
    // Productos de ejemplo inspirados en lo que publica la tienda en Instagram.
    // Precios orientativos: cámbialos por los reales.
    // precioAntes != null -> sale con "DESCUENTO X%". stock <= 3 -> "Últimas unidades", < 10 -> "Quedan menos de 10".
    private static final List<Producto> PRODUCTOS = List.of(
            new Producto(1, "Chaqueta corazón bordado", "Abrigos y chaquetas", 42.40, 49.90,
                    "Chaqueta oversize con corazón bordado en lentejuelas y estrellas. La prenda que todo el mundo nos pregunta.",
                    List.of(c("Kaki", "#8b8a6e"), c("Negro", "#2a2a2a")), TALLAS, true, true, "#b7b49a", "#8b8a6e", "/img/productos/1.jpg", null, 3),
            new Producto(2, "Pantalón palazzo fluido", "Ropa", 32.90, null,
                    "Palazzo de tiro alto con cinturón, tejido fluido que cae precioso. Combina con todo.",
                    List.of(c("Verde salvia", "#9aa58a"), c("Beige", "#d9c7ad"), c("Negro", "#2a2a2a")), TALLAS, false, true, "#c3cbb4", "#9aa58a", "/img/productos/2.jpg", null, 8),
            new Producto(4, "Sudadera estrellas niña", "MiMi Kids", 19.90, 24.90,
                    "Sudadera de felpa con estrellas, cómoda y calentita para el cole.",
                    List.of(c("Granate", "#7c2e3f")), KIDS, false, true, "#b46a7c", "#7c2e3f", "/img/productos/4.jpg", null, 12),
            new Producto(5, "Vaquero estampado", "Ropa", 30.50, 35.90,
                    "Vaquero recto con estampado, de los que alegran cualquier look.",
                    List.of(c("Azul", "#4a5a7a")), TALLAS, false, true, "#7d8aa6", "#4a5a7a", "/img/productos/5.jpg", null, 6),
            new Producto(6, "Blusa fruncida", "Ropa", 22.90, null,
                    "Blusa de manga larga con fruncido lateral que favorece muchísimo.",
                    List.of(c("Chocolate", "#6b4a3a"), c("Negro", "#2a2a2a"), c("Blanco", "#f6f1ea")), TALLAS, false, true, "#a07e6c", "#6b4a3a", "/img/productos/6.jpg", null, 20),
            new Producto(10, "Bailarinas de terciopelo", "Calzado", 25.90, null,
                    "Bailarinas de terciopelo con elástico y suela de yute. Comodísimas.",
                    List.of(c("Beige", "#cdb49b"), c("Verde", "#8c9a6a"), c("Burdeos", "#6e2f3a")), CALZADO, true, true, "#e0cdb9", "#cdb49b", "/img/productos/10.jpg", "Bailarinas", 4),
            new Producto(11, "Bolso saco de pedrería", "Bolsos", 29.90, null,
                    "Bolso tipo saco con pedrería, asa joya y cadena larga. Para bodas, comuniones y noches especiales.",
                    List.of(c("Plata", "#c9c9c9"), c("Dorado", "#c8a95c"), c("Multicolor", "#8a4b6a")), UNICA, false, true, "#e7b2c1", "#c07f86", "/img/productos/11.jpg", null, 9),
            new Producto(12, "Clutch de brillantes", "Bolsos", 24.90, null,
                    "Clutch fruncido cubierto de brillantes, con cadena. El toque de brillo para cualquier look.",
                    List.of(c("Plata", "#bfbfbf"), c("Negro", "#2a2a2a"), c("Dorado", "#c8a95c")), UNICA, false, true, "#e3d6b4", "#c8a95c", "/img/productos/12.jpg", null, 15),
            new Producto(13, "Conjuntos MiMi Kids", "MiMi Kids", 24.90, null,
                    "Conjuntos de niña: falda de volantes, punto, polipiel... Pregúntanos por modelos y tallas.",
                    List.of(c("Rosa", "#eab8c6"), c("Lila", "#c7b2d8")), KIDS, true, true, "#d6e2cb", "#9cae8a", "/img/productos/13.jpg", null, 20),
            new Producto(15, "Bota alta slouchy de tacón", "Calzado", 34.30, 42.90,
                    "Bota alta efecto ante con caña arrugada y tacón fino. Elegante y comodísima.",
                    List.of(c("Marrón chocolate", "#5a4033")), CALZADO, true, true, "#8a6f60", "#5a4033", "/img/productos/15.jpg", "Botas", 2),
            new Producto(16, "Bota camperas bordada camel", "Calzado", 45.90, null,
                    "Bota campera efecto ante con bordado y brillantes, tacón cowboy bajo.",
                    List.of(c("Camel", "#c49a62")), CALZADO, true, true, "#dbbd93", "#c49a62", "/img/productos/16.jpg", "Botas", 7),
            new Producto(17, "Bota camperas bordada negra", "Calzado", 45.90, null,
                    "Bota campera efecto ante en negro con bordado de brillantes. Va con todo.",
                    List.of(c("Negro", "#2a2a2a")), CALZADO, true, true, "#5a5a5a", "#2a2a2a", "/img/productos/17.jpg", "Botas", 10),
            new Producto(18, "Sandalia de cuña con flor marrón", "Calzado", 39.90, null,
                    "Sandalia de cuña de esparto con flor de lona y pulsera al tobillo. Cómoda para todo el día.",
                    List.of(c("Marrón", "#6b4f44")), CALZADO, true, true, "#9c8073", "#6b4f44", "/img/productos/18.jpg", "Sandalias", 20),
            new Producto(19, "Sandalia de cuña con flor rosa", "Calzado", 39.90, null,
                    "Sandalia de cuña de esparto con flor de lona ribeteada en negro y pulsera al tobillo.",
                    List.of(c("Rosa", "#e3a7a4")), CALZADO, true, true, "#f0c9c6", "#e3a7a4", "/img/productos/19.jpg", "Sandalias", 5),
            new Producto(20, "Mercedita terciopelo con tachuelas negra", "Calzado", 25.40, 29.90,
                    "Mercedita de terciopelo con tachuelas plateadas y doble tira. Rockera y femenina.",
                    List.of(c("Negro", "#1f1f1f")), CALZADO, true, true, "#4a4a4a", "#1f1f1f", "/img/productos/20.jpg", "Bailarinas", 3),
            new Producto(21, "Mercedita terciopelo con tachuelas burdeos", "Calzado", 29.90, null,
                    "Mercedita de terciopelo burdeos con tachuelas plateadas y doble tira.",
                    List.of(c("Burdeos", "#7a2333")), CALZADO, true, true, "#a8505f", "#7a2333", "/img/productos/21.jpg", "Bailarinas", 12),
            new Producto(22, "Conjunto sudadera y pantalón leopardo", "Conjuntos", 35.90, 44.90,
                    "Sudadera con capucha oversize y pantalón ancho, con detalles en estampado de leopardo en cintura y cordones.",
                    List.of(c("Beige", "#d9cbb8"), c("Negro", "#1f1f1f")), TALLAS, true, true, "#e6dccd", "#bfae97", "/img/productos/22.jpg", null, 8),
            new Producto(23, "Conjunto blusa vichy y pantalón marino", "Conjuntos", 49.90, null,
                    "Blusa de cuadros con nido de abeja y volante, y pantalón ancho azul marino con cinturón.",
                    List.of(c("Marino", "#1f2f5a")), TALLAS, true, true, "#c9c0b3", "#1f2f5a", "/img/productos/23.jpg", null, 4),
            new Producto(24, "Conjunto camiseta volantes y pantalón vichy", "Conjuntos", 39.90, null,
                    "Camiseta crudo con mangas de volante vichy y pantalón de cuadros azul con flores bordadas. Fresquito y alegre.",
                    List.of(c("Azul", "#7fa1d9")), TALLAS, true, true, "#dfe7f5", "#7fa1d9", "/img/productos/24.jpg", null, 20),
            new Producto(25, "Conjunto top punto y pantalón palmeras", "Conjuntos", 36.45, 42.90,
                    "Top de punto de tirantes anchos y pantalón fluido estampado de palmeras con cinturón de rafia.",
                    List.of(c("Naranja / Marrón", "#e8956a")), TALLAS, true, true, "#f0b896", "#5b3a2a", "/img/productos/25.jpg", null, 9));

    @GetMapping("/tienda")
    public TiendaInfo tienda() {
        return TIENDA;
    }

    @GetMapping("/productos")
    public List<Producto> productos(
            @RequestParam(required = false) String categoria,
            @RequestParam(required = false) Boolean destacados) {
        return PRODUCTOS.stream()
                .filter(p -> categoria == null || categoria.isBlank() || p.categoria().equalsIgnoreCase(categoria))
                .filter(p -> destacados == null || !destacados || p.destacado())
                .toList();
    }

    @GetMapping("/productos/{id}")
    public ResponseEntity<Producto> producto(@PathVariable int id) {
        return PRODUCTOS.stream()
                .filter(p -> p.id() == id)
                .findFirst()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
