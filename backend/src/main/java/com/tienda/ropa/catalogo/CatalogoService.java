package com.tienda.ropa.catalogo;

import com.tienda.ropa.Catalogo;
import com.tienda.ropa.Producto;
import com.tienda.ropa.cuenta.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** El catálogo de la tienda, guardado en la base de datos y editable desde el panel de administración. */
@Service
public class CatalogoService {

    private static final Logger log = LoggerFactory.getLogger(CatalogoService.class);
    public static final int MAX_FOTOS = 8;
    static final String RUTA_FOTOS = "/api/productos/fotos/";

    private final ProductoRepo productos;
    private final VarianteRepo variantes;
    private final FotoProductoRepo fotos;
    private final SubfiltroRepo subfiltros;

    public CatalogoService(ProductoRepo productos, VarianteRepo variantes, FotoProductoRepo fotos, SubfiltroRepo subfiltros) {
        this.subfiltros = subfiltros;
        this.productos = productos;
        this.variantes = variantes;
        this.fotos = fotos;
    }

    // ------------------------------------------------------------ lectura pública

    @Transactional(readOnly = true)
    public List<Producto> todos() {
        return construir(productos.findByActivoTrueOrderByIdAsc());
    }

    @Transactional(readOnly = true)
    public Optional<Producto> buscar(int id) {
        return productos.findById(id).filter(ProductoEntidad::isActivo).map(p -> construir(List.of(p)).get(0));
    }

    /** Nombre de una prenda aunque ahora esté oculta (para opiniones antiguas). */
    @Transactional(readOnly = true)
    public String nombre(int id) {
        return productos.findById(id).map(ProductoEntidad::getNombre).orElse("Prenda");
    }

    private List<Producto> construir(List<ProductoEntidad> lista) {
        if (lista.isEmpty()) return List.of();
        List<Integer> ids = lista.stream().map(ProductoEntidad::getId).toList();
        Map<Integer, List<VarianteEntidad>> vars = variantes.findByProductoIdInOrderByIdAsc(ids).stream()
                .collect(Collectors.groupingBy(VarianteEntidad::getProductoId));
        Map<Integer, List<Long>> fts = new LinkedHashMap<>();
        for (Object[] fila : fotos.idsDe(ids)) {
            fts.computeIfAbsent((Integer) fila[0], k -> new ArrayList<>()).add((Long) fila[1]);
        }
        List<Producto> salida = new ArrayList<>();
        for (ProductoEntidad e : lista) {
            List<VarianteEntidad> vs = vars.getOrDefault(e.getId(), List.of());
            Map<String, String> colores = new LinkedHashMap<>();
            Set<String> tallas = new LinkedHashSet<>();
            int stock = 0;
            List<Producto.Variante> vv = new ArrayList<>();
            for (VarianteEntidad v : vs) {
                colores.putIfAbsent(v.getColor(), v.getHex());
                tallas.add(v.getTalla());
                stock += v.getUnidades();
                vv.add(new Producto.Variante(v.getColor(), v.getTalla(), v.getUnidades()));
            }
            List<String> urls = fts.getOrDefault(e.getId(), List.of()).stream().map(f -> RUTA_FOTOS + f).toList();
            String imagen = !urls.isEmpty() ? urls.get(0) : e.getImagenFija();
            salida.add(new Producto(e.getId(), e.getNombre(), e.getCategoria(), e.getPrecio().doubleValue(),
                    e.getPrecioAntes() == null ? null : e.getPrecioAntes().doubleValue(),
                    e.getDescripcion() == null ? "" : e.getDescripcion(),
                    colores.entrySet().stream().map(c -> new Producto.Color(c.getKey(), c.getValue())).toList(),
                    List.copyOf(tallas), e.isNuevo(), e.isDestacado(),
                    e.getTonoA() == null ? "#e8d5db" : e.getTonoA(), e.getTonoB() == null ? "#7a2333" : e.getTonoB(),
                    imagen, e.getTipo(), stock, urls, vv));
        }
        return salida;
    }

    // ------------------------------------------------------------ unidades

    /** Resta unidades de una variante. false si ya no quedan suficientes. */
    @Transactional
    public boolean descontar(int productoId, String color, String talla, int cantidad) {
        return variantes.restar(productoId, color, talla, cantidad) > 0;
    }

    @Transactional
    public void reponer(int productoId, String color, String talla, int cantidad) {
        variantes.sumar(productoId, color, talla, cantidad);
    }

    // ------------------------------------------------------------ administración

    @Transactional(readOnly = true)
    public List<CatalogoDtos.ProductoAdmin> listarAdmin() {
        List<ProductoEntidad> lista = productos.findAllByOrderByIdAsc();
        if (lista.isEmpty()) return List.of();
        List<Integer> ids = lista.stream().map(ProductoEntidad::getId).toList();
        Map<Integer, List<VarianteEntidad>> vars = variantes.findByProductoIdInOrderByIdAsc(ids).stream()
                .collect(Collectors.groupingBy(VarianteEntidad::getProductoId));
        Map<Integer, List<Long>> fts = new LinkedHashMap<>();
        for (Object[] fila : fotos.idsDe(ids)) {
            fts.computeIfAbsent((Integer) fila[0], k -> new ArrayList<>()).add((Long) fila[1]);
        }
        return lista.stream().map(e -> {
            BigDecimal normal = e.getPrecioAntes() != null ? e.getPrecioAntes() : e.getPrecio();
            int descuento = 0;
            if (e.getPrecioAntes() != null && e.getPrecioAntes().signum() > 0) {
                descuento = BigDecimal.ONE.subtract(e.getPrecio().divide(e.getPrecioAntes(), 4, RoundingMode.HALF_UP))
                        .multiply(BigDecimal.valueOf(100)).setScale(0, RoundingMode.HALF_UP).intValue();
            }
            List<CatalogoDtos.VarianteForm> vs = vars.getOrDefault(e.getId(), List.of()).stream()
                    .map(v -> new CatalogoDtos.VarianteForm(v.getColor(), v.getHex(), v.getTalla(), v.getUnidades())).toList();
            return new CatalogoDtos.ProductoAdmin(e.getId(), e.getNombre(), e.getCategoria(), e.getTipo(), normal,
                    descuento, e.getPrecio(), e.getDescripcion() == null ? "" : e.getDescripcion(), e.isNuevo(),
                    e.isDestacado(), e.isActivo(), vs, fts.getOrDefault(e.getId(), List.of()), e.getImagenFija());
        }).toList();
    }

    @Transactional
    public int crear(CatalogoDtos.ProductoForm f) {
        ProductoEntidad e = new ProductoEntidad();
        e.setId(productos.maxId() + 1);
        aplicar(e, f);
        productos.save(e);
        guardarVariantes(e.getId(), f.variantes());
        return e.getId();
    }

    @Transactional
    public void actualizar(int id, CatalogoDtos.ProductoForm f) {
        ProductoEntidad e = productos.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe esa prenda."));
        aplicar(e, f);
        productos.save(e);
        variantes.borrarDe(id);
        variantes.flush();
        guardarVariantes(id, f.variantes());
    }

    @Transactional
    public void eliminar(int id) {
        if (!productos.existsById(id)) throw new ApiException(HttpStatus.NOT_FOUND, "No existe esa prenda.");
        fotos.borrarDe(id);
        variantes.borrarDe(id);
        productos.deleteById(id);
    }

    private void aplicar(ProductoEntidad e, CatalogoDtos.ProductoForm f) {
        String nombre = f.nombre() == null ? "" : f.nombre().trim();
        if (nombre.isEmpty() || nombre.length() > 160) throw new ApiException(HttpStatus.BAD_REQUEST, "Escribe el título de la prenda (máximo 160 letras).");
        if (f.categoria() == null || !Catalogo.CATEGORIAS.contains(f.categoria())) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige una categoría.");
        if (f.precio() == null || f.precio().compareTo(new BigDecimal("0.01")) < 0 || f.precio().compareTo(new BigDecimal("100000")) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Pon un precio válido.");
        }
        int dto = f.descuento() == null ? 0 : f.descuento();
        if (dto < 0 || dto > 90) throw new ApiException(HttpStatus.BAD_REQUEST, "El descuento debe estar entre 1 y 90 %.");
        BigDecimal normal = f.precio().setScale(2, RoundingMode.HALF_UP);
        e.setNombre(nombre);
        e.setCategoria(f.categoria());
        String tipo = f.tipo() == null ? "" : f.tipo().trim();
        e.setTipo(tipo.isEmpty() ? null : tipo.substring(0, Math.min(60, tipo.length())));
        if (dto > 0) {
            BigDecimal final_ = normal.multiply(BigDecimal.valueOf(100 - dto)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            e.setPrecioAntes(normal);
            e.setPrecio(final_);
        } else {
            e.setPrecioAntes(null);
            e.setPrecio(normal);
        }
        String desc = f.descripcion() == null ? "" : f.descripcion().trim();
        e.setDescripcion(desc.substring(0, Math.min(2000, desc.length())));
        e.setNuevo(f.nuevo());
        e.setDestacado(f.destacado());
        e.setActivo(f.activo());
        if (f.variantes() == null || f.variantes().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Añade al menos un color con una talla.");
        }
        String hex = limpiarHex(f.variantes().get(0).hex());
        e.setTonoA(hex);
        e.setTonoB(hex);
    }

    private void guardarVariantes(int productoId, List<CatalogoDtos.VarianteForm> lista) {
        Map<String, VarianteEntidad> unicas = new LinkedHashMap<>();
        for (CatalogoDtos.VarianteForm v : lista) {
            String color = v.color() == null ? "" : v.color().trim();
            String talla = v.talla() == null ? "" : v.talla().trim();
            if (color.isEmpty() || color.length() > 60) throw new ApiException(HttpStatus.BAD_REQUEST, "Cada color necesita un nombre.");
            if (talla.isEmpty() || talla.length() > 40) throw new ApiException(HttpStatus.BAD_REQUEST, "Cada talla necesita un nombre.");
            if (v.unidades() < 0 || v.unidades() > 9999) throw new ApiException(HttpStatus.BAD_REQUEST, "Las unidades deben estar entre 0 y 9999.");
            String clave = color + "\u0000" + talla;
            VarianteEntidad previa = unicas.get(clave);
            int unidades = v.unidades() + (previa == null ? 0 : previa.getUnidades());
            unicas.put(clave, new VarianteEntidad(productoId, color, limpiarHex(v.hex()), talla, unidades));
        }
        variantes.saveAll(unicas.values());
    }

    private static String limpiarHex(String hex) {
        return hex != null && hex.matches("#[0-9a-fA-F]{6}") ? hex.toLowerCase() : "#cccccc";
    }

    // ------------------------------------------------------------ fotos

    @Transactional(readOnly = true)
    public FotoProducto foto(long id) {
        return fotos.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe esa foto."));
    }

    @Transactional
    public void anadirFotos(int productoId, List<MultipartFile> archivos) {
        if (!productos.existsById(productoId)) throw new ApiException(HttpStatus.NOT_FOUND, "No existe esa prenda.");
        List<MultipartFile> subidas = archivos == null ? List.of() : archivos.stream().filter(a -> !a.isEmpty()).toList();
        if (subidas.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige al menos una foto.");
        if (fotos.countByProductoId(productoId) + subidas.size() > MAX_FOTOS) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Una prenda puede tener hasta " + MAX_FOTOS + " fotos.");
        }
        int orden = fotos.mayorOrden(productoId);
        for (MultipartFile a : subidas) {
            byte[] bytes;
            try {
                bytes = a.getBytes();
            } catch (java.io.IOException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "No se ha podido leer una de las fotos.");
            }
            if (bytes.length > FotoProducto.MAX_BYTES) throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "Cada foto debe pesar menos de 1 MB.");
            String tipo = tipoImagen(bytes);
            if (tipo == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Solo se admiten fotos JPG, PNG o WebP.");
            fotos.save(new FotoProducto(productoId, ++orden, tipo, bytes));
        }
    }

    @Transactional
    public void borrarFoto(int productoId, long fotoId) {
        FotoProducto f = foto(fotoId);
        if (!f.getProductoId().equals(productoId)) throw new ApiException(HttpStatus.NOT_FOUND, "No existe esa foto.");
        fotos.delete(f);
    }

    @Transactional
    public void fotoPrincipal(int productoId, long fotoId) {
        FotoProducto f = foto(fotoId);
        if (!f.getProductoId().equals(productoId)) throw new ApiException(HttpStatus.NOT_FOUND, "No existe esa foto.");
        f.setOrden(fotos.menorOrden(productoId) - 1);
        fotos.save(f);
    }

    static String tipoImagen(byte[] b) {
        if (b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (b.length > 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        return null;
    }

    // ------------------------------------------------------------ subfiltros

    @Transactional(readOnly = true)
    public List<CatalogoDtos.SubfiltroDto> listarSubfiltros() {
        return subfiltros.findAllByOrderByIdAsc().stream()
                .map(s -> new CatalogoDtos.SubfiltroDto(s.getId(), s.getCategoria(), s.getNombre())).toList();
    }

    @Transactional
    public void anadirSubfiltro(CatalogoDtos.SubfiltroForm f) {
        if (f.categoria() == null || !Catalogo.CATEGORIAS.contains(f.categoria())) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige una categoría.");
        String nombre = f.nombre() == null ? "" : f.nombre().trim().replaceAll("\\s+", " ");
        if (nombre.isEmpty() || nombre.length() > 60) throw new ApiException(HttpStatus.BAD_REQUEST, "Escribe el nombre del subfiltro (máximo 60 letras).");
        boolean existe = subfiltros.findAllByOrderByIdAsc().stream()
                .anyMatch(s -> s.getCategoria().equals(f.categoria()) && s.getNombre().equalsIgnoreCase(nombre));
        if (existe) throw new ApiException(HttpStatus.CONFLICT, "Ese subfiltro ya existe en " + f.categoria() + ".");
        subfiltros.save(new Subfiltro(f.categoria(), nombre));
    }

    @Transactional
    public void quitarSubfiltro(long id) {
        Subfiltro s = subfiltros.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe ese subfiltro."));
        long enUso = productos.countByCategoriaAndTipo(s.getCategoria(), s.getNombre());
        if (enUso > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Hay " + enUso + (enUso == 1 ? " prenda" : " prendas")
                    + " con el tipo «" + s.getNombre() + "». Cámbialas de tipo antes de quitarlo.");
        }
        subfiltros.delete(s);
    }

    /** Primera vez: los subfiltros de siempre más los tipos que ya usen las prendas. */
    @Transactional
    public void sembrarSubfiltros() {
        if (subfiltros.count() > 0) return;
        Map<String, Set<String>> base = new LinkedHashMap<>();
        base.put("Ropa", new LinkedHashSet<>(List.of("Conjuntos", "Abrigos y chaquetas", "Pantalones", "Blusas y camisetas")));
        base.put("Calzado", new LinkedHashSet<>(List.of("Botas", "Bailarinas", "Sandalias")));
        base.put("MiMi Kids", new LinkedHashSet<>(List.of("Ropa", "Calzado", "Complementos")));
        for (ProductoEntidad p : productos.findAllByOrderByIdAsc()) {
            if (p.getTipo() != null && !p.getTipo().isBlank()) base.computeIfAbsent(p.getCategoria(), k -> new LinkedHashSet<>()).add(p.getTipo());
        }
        base.forEach((cat, tipos) -> tipos.forEach(t -> subfiltros.save(new Subfiltro(cat, t))));
    }

    // ------------------------------------------------------------ datos de ejemplo

    /** Primera vez: copia las prendas de ejemplo de Catalogo.java a la base de datos. */
    @Transactional
    public void sembrar() {
        if (productos.count() > 0) return;
        for (Producto p : Catalogo.todos()) {
            ProductoEntidad e = new ProductoEntidad();
            e.setId(p.id());
            e.setNombre(p.nombre());
            e.setCategoria(p.categoria());
            e.setTipo(p.tipo());
            e.setPrecio(BigDecimal.valueOf(p.precio()).setScale(2, RoundingMode.HALF_UP));
            e.setPrecioAntes(p.precioAntes() == null ? null : BigDecimal.valueOf(p.precioAntes()).setScale(2, RoundingMode.HALF_UP));
            e.setDescripcion(p.descripcion());
            e.setNuevo(p.nuevo());
            e.setDestacado(p.destacado());
            e.setTonoA(p.tonoA());
            e.setTonoB(p.tonoB());
            e.setImagenFija(p.imagen());
            productos.save(e);
            int nTallas = Math.max(1, p.tallas().size());
            int base = Math.max(2, (p.stock() + nTallas - 1) / nTallas);
            for (Producto.Color c : p.colores()) {
                for (String t : p.tallas()) {
                    variantes.save(new VarianteEntidad(p.id(), c.nombre(), limpiarHex(c.hex()), t, p.stock() <= 0 ? 0 : base));
                }
            }
        }
        log.info("Catálogo de ejemplo cargado en la base de datos ({} prendas).", productos.count());
    }
}
