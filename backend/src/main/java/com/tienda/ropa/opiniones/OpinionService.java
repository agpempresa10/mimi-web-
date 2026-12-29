package com.tienda.ropa.opiniones;

import com.tienda.ropa.catalogo.CatalogoService;
import com.tienda.ropa.cuenta.ApiException;
import com.tienda.ropa.cuenta.Usuario;
import com.tienda.ropa.cuenta.UsuarioRepo;
import com.tienda.ropa.opiniones.OpinionDtos.OpinionAdminDto;
import com.tienda.ropa.opiniones.OpinionDtos.OpinionDto;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** Opiniones de clientas con fotos. Se suben con cuenta y se publican cuando el admin las aprueba. */
@Service
public class OpinionService {

    static final int MAX_FOTOS = 5;
    static final int MAX_PUBLICAS = 40;

    private final OpinionRepo opiniones;
    private final OpinionFotoRepo fotos;
    private final UsuarioRepo usuarios;
    private final CatalogoService catalogo;

    public OpinionService(OpinionRepo opiniones, OpinionFotoRepo fotos, UsuarioRepo usuarios, CatalogoService catalogo) {
        this.catalogo = catalogo;
        this.opiniones = opiniones;
        this.fotos = fotos;
        this.usuarios = usuarios;
    }

    // ---------------------------------------------------------------- público

    @Transactional(readOnly = true)
    public List<OpinionDto> publicas(Integer productoId) {
        List<Opinion> lista = productoId == null
                ? opiniones.findByEstadoOrderByCreadoEnDesc(Opinion.APROBADA)
                : opiniones.findByEstadoAndProductoIdOrderByCreadoEnDesc(Opinion.APROBADA, productoId);
        if (lista.size() > MAX_PUBLICAS) lista = lista.subList(0, MAX_PUBLICAS);
        Map<Long, List<Long>> porOpinion = fotosPorOpinion(lista);
        return lista.stream()
                .map(o -> new OpinionDto(o.getId(), o.getProductoId(), nombreProducto(o.getProductoId()), o.getNombre(),
                        o.getEstrellas(), o.getTexto(), porOpinion.getOrDefault(o.getId(), List.of()), o.getCreadoEn()))
                .toList();
    }

    /** Foto de una opinión aprobada. El admin puede ver también las pendientes. */
    @Transactional(readOnly = true)
    public OpinionFoto foto(Long id, boolean admin) {
        OpinionFoto f = fotos.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe esa foto."));
        if (!admin) {
            boolean aprobada = opiniones.findById(f.getOpinionId()).map(o -> Opinion.APROBADA.equals(o.getEstado())).orElse(false);
            if (!aprobada) throw new ApiException(HttpStatus.NOT_FOUND, "No existe esa foto.");
        }
        return f;
    }

    // ---------------------------------------------------------------- clientas

    @Transactional
    public void crear(Usuario u, String nombre, int productoId, int estrellas, String texto, List<MultipartFile> archivos) {
        if (catalogo.buscar(productoId).isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige la prenda que has comprado.");
        if (estrellas < 1 || estrellas > 5) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige de 1 a 5 estrellas.");
        String limpio = texto == null ? "" : texto.trim().replaceAll("\\s+", " ");
        if (limpio.length() < 10) throw new ApiException(HttpStatus.BAD_REQUEST, "Cuéntanos un poco más (mínimo 10 letras).");
        if (limpio.length() > 600) throw new ApiException(HttpStatus.BAD_REQUEST, "El texto es demasiado largo (máximo 600 letras).");

        List<MultipartFile> subidas = archivos == null ? List.of() : archivos.stream().filter(a -> !a.isEmpty()).toList();
        if (subidas.size() > MAX_FOTOS) throw new ApiException(HttpStatus.BAD_REQUEST, "Puedes subir hasta " + MAX_FOTOS + " fotos.");

        if (opiniones.existsByUsuarioIdAndProductoId(u.getId(), productoId)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya nos has enviado una opinión de esta prenda. ¡Gracias!");
        }

        List<byte[]> datos = new ArrayList<>();
        List<String> tipos = new ArrayList<>();
        for (MultipartFile a : subidas) {
            byte[] bytes;
            try {
                bytes = a.getBytes();
            } catch (IOException e) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "No se ha podido leer una de las fotos.");
            }
            if (bytes.length > OpinionFoto.MAX_BYTES) {
                throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "Cada foto debe pesar menos de 1 MB.");
            }
            String tipo = tipoImagen(bytes);
            if (tipo == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Solo se admiten fotos JPG, PNG o WebP.");
            datos.add(bytes);
            tipos.add(tipo);
        }

        Opinion o = new Opinion();
        o.setUsuarioId(u.getId());
        String elegido = nombre == null ? "" : nombre.trim().replaceAll("\\s+", " ");
        o.setNombre(elegido.isEmpty() ? nombreVisible(u) : elegido.length() > 60 ? elegido.substring(0, 60) : elegido);
        o.setProductoId(productoId);
        o.setEstrellas(estrellas);
        o.setTexto(limpio);
        o = opiniones.save(o);
        for (int i = 0; i < datos.size(); i++) fotos.save(new OpinionFoto(o.getId(), tipos.get(i), datos.get(i)));
    }

    // ---------------------------------------------------------------- admin

    /** Opinión que añade el admin a mano (p. ej. una clienta que la mandó por WhatsApp). Sale ya aprobada. */
    @Transactional
    public void crearComoAdmin(Usuario admin, String nombre, int productoId, int estrellas, String texto, List<MultipartFile> archivos) {
        if (catalogo.buscar(productoId).isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige la prenda.");
        String quien = nombre == null ? "" : nombre.trim().replaceAll("\\s+", " ");
        if (quien.isEmpty() || quien.length() > 60) throw new ApiException(HttpStatus.BAD_REQUEST, "Escribe el nombre de la clienta (por ejemplo, Ana M.).");
        if (estrellas < 1 || estrellas > 5) throw new ApiException(HttpStatus.BAD_REQUEST, "Elige de 1 a 5 estrellas.");
        String limpio = texto == null ? "" : texto.trim().replaceAll("\\s+", " ");
        if (limpio.length() < 10) throw new ApiException(HttpStatus.BAD_REQUEST, "El texto es muy corto (mínimo 10 letras).");
        if (limpio.length() > 600) throw new ApiException(HttpStatus.BAD_REQUEST, "El texto es demasiado largo (máximo 600 letras).");
        List<MultipartFile> subidas = archivos == null ? List.of() : archivos.stream().filter(a -> !a.isEmpty()).toList();
        if (subidas.size() > MAX_FOTOS) throw new ApiException(HttpStatus.BAD_REQUEST, "Hasta " + MAX_FOTOS + " fotos.");
        List<byte[]> datos = new ArrayList<>();
        List<String> tipos = new ArrayList<>();
        for (MultipartFile a : subidas) {
            byte[] bytes;
            try {
                bytes = a.getBytes();
            } catch (IOException e) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "No se ha podido leer una de las fotos.");
            }
            if (bytes.length > OpinionFoto.MAX_BYTES) throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "Cada foto debe pesar menos de 1 MB.");
            String tipo = tipoImagen(bytes);
            if (tipo == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Solo se admiten fotos JPG, PNG o WebP.");
            datos.add(bytes);
            tipos.add(tipo);
        }
        Opinion o = new Opinion();
        o.setUsuarioId(admin.getId());
        o.setNombre(quien);
        o.setProductoId(productoId);
        o.setEstrellas(estrellas);
        o.setTexto(limpio);
        o.setEstado(Opinion.APROBADA);
        o = opiniones.save(o);
        for (int i = 0; i < datos.size(); i++) fotos.save(new OpinionFoto(o.getId(), tipos.get(i), datos.get(i)));
    }

    @Transactional(readOnly = true)
    public List<OpinionAdminDto> todas() {
        List<Opinion> lista = opiniones.findAllByOrderByCreadoEnDesc();
        Map<Long, List<Long>> porOpinion = fotosPorOpinion(lista);
        Map<Long, String> emails = new HashMap<>();
        for (Opinion o : lista) {
            emails.computeIfAbsent(o.getUsuarioId(), id -> usuarios.findById(id).map(Usuario::getEmail).orElse(null));
        }
        return lista.stream()
                .map(o -> new OpinionAdminDto(o.getId(), o.getProductoId(), nombreProducto(o.getProductoId()), o.getNombre(),
                        emails.get(o.getUsuarioId()), o.getEstrellas(), o.getTexto(),
                        porOpinion.getOrDefault(o.getId(), List.of()), o.getEstado(), o.getCreadoEn()))
                .toList();
    }

    @Transactional
    public void aprobar(Long id) {
        Opinion o = opiniones.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No existe esa opinión."));
        o.setEstado(Opinion.APROBADA);
        opiniones.save(o);
    }

    @Transactional
    public void eliminar(Long id) {
        if (!opiniones.existsById(id)) throw new ApiException(HttpStatus.NOT_FOUND, "No existe esa opinión.");
        fotos.borrarDe(Set.of(id));
        opiniones.deleteById(id);
    }

    /** Al borrar una cuenta se borran también sus opiniones y fotos. */
    @Transactional
    public void borrarDeUsuario(Long usuarioId) {
        List<Long> ids = opiniones.idsDeUsuario(usuarioId);
        if (ids.isEmpty()) return;
        fotos.borrarDe(ids);
        opiniones.borrarDeUsuario(usuarioId);
    }

    // ---------------------------------------------------------------- utilidades

    private Map<Long, List<Long>> fotosPorOpinion(List<Opinion> lista) {
        if (lista.isEmpty()) return Map.of();
        List<Long> ids = lista.stream().map(Opinion::getId).toList();
        return fotos.idsDe(ids).stream().collect(Collectors.groupingBy(
                fila -> (Long) fila[0],
                Collectors.mapping(fila -> (Long) fila[1], Collectors.toList())));
    }

    private String nombreProducto(int id) {
        return catalogo.nombre(id);
    }

    private static String nombreVisible(Usuario u) {
        String nombre = u.getNombre() == null ? "" : u.getNombre().trim();
        String ap = u.getApellidos() == null ? "" : u.getApellidos().trim();
        String texto = ap.isEmpty() ? nombre : nombre + " " + Character.toUpperCase(ap.charAt(0)) + ".";
        return texto.length() > 60 ? texto.substring(0, 60) : texto;
    }

    /** Tipo real de la imagen según sus primeros bytes, o null si no es JPG, PNG ni WebP. */
    static String tipoImagen(byte[] b) {
        if (b.length > 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (b.length > 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        return null;
    }
}
