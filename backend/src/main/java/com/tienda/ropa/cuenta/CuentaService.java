package com.tienda.ropa.cuenta;

import com.tienda.ropa.TiendaProperties;
import com.tienda.ropa.cuenta.Dtos.*;
import com.tienda.ropa.opiniones.OpinionService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Arrays;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Registro, inicio de sesión y gestión de la cuenta de la clienta. */
@Service
public class CuentaService {

    private static final Logger log = LoggerFactory.getLogger(CuentaService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Duration VIDA_SESION = Duration.ofDays(30);
    private static final Duration VIDA_RECUPERACION = Duration.ofHours(1);
    private static final int MAX_FALLOS = 5;
    private static final Duration BLOQUEO = Duration.ofMinutes(10);
    private static final int MAX_DIRECCIONES = 10;

    private record Fallos(int veces, Instant bloqueadoHasta) {}

    private final UsuarioRepo usuarios;
    private final DireccionRepo direcciones;
    private final TokenRepo tokens;
    private final PedidoClienteRepo pedidos;
    private final PasswordEncoder encoder;
    private final TiendaProperties tienda;
    private final OpinionService opiniones;
    /** Hash de mentira para que el login tarde lo mismo exista o no el email. */
    private final String hashFalso;
    /** Emails que son administradoras (admin.emails / ADMIN_EMAILS, separados por comas). */
    private final Set<String> admins;
    private final Map<String, Fallos> fallos = new ConcurrentHashMap<>();

    public CuentaService(UsuarioRepo usuarios, DireccionRepo direcciones, TokenRepo tokens,
                         PedidoClienteRepo pedidos, PasswordEncoder encoder, TiendaProperties tienda,
                         OpinionService opiniones, @Value("${admin.emails:}") String admins) {
        this.usuarios = usuarios;
        this.direcciones = direcciones;
        this.tokens = tokens;
        this.pedidos = pedidos;
        this.encoder = encoder;
        this.tienda = tienda;
        this.opiniones = opiniones;
        this.hashFalso = encoder.encode("no-existe-" + RANDOM.nextLong());
        this.admins = Arrays.stream(admins.split(",")).map(CuentaService::normalizar).filter(e -> !e.isEmpty()).collect(java.util.stream.Collectors.toSet());
    }

    /** Al arrancar, las cuentas cuyo email está en admin.emails pasan a ser administradoras. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void promoverAdmins() {
        for (String email : admins) {
            usuarios.findByEmail(email).filter(u -> !"ADMIN".equals(u.getRol())).ifPresent(u -> {
                u.setRol("ADMIN");
                usuarios.save(u);
                log.info("{} es ahora administradora", email);
            });
        }
        if (admins.isEmpty()) log.info("Panel de administración: nadie es admin todavía (define admin.emails / ADMIN_EMAILS).");
    }

    public Usuario exigirAdmin(String cabecera) {
        Usuario u = exigir(cabecera);
        if (!"ADMIN".equals(u.getRol())) throw new ApiException(HttpStatus.FORBIDDEN, "No tienes permiso para esto.");
        return u;
    }

    // ---------------------------------------------------------------- registro e inicio de sesión

    @Transactional
    public SesionDto registro(RegistroRequest r) {
        String email = normalizar(r.email());
        if (usuarios.findByEmail(email).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese email. Prueba a iniciar sesión.");
        }
        Usuario u = new Usuario();
        u.setNombre(r.nombre().trim());
        u.setApellidos(limpiar(r.apellidos()));
        u.setEmail(email);
        u.setTelefono(limpiar(r.telefono()));
        u.setMarketing(r.marketing());
        u.setPasswordHash(encoder.encode(r.password()));
        if (admins.contains(email)) u.setRol("ADMIN");
        try {
            u = usuarios.saveAndFlush(u);
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese email. Prueba a iniciar sesión.");
        }
        log.info("Cuenta nueva: {}", email);
        return nuevaSesion(u);
    }

    @Transactional
    public SesionDto login(LoginRequest r) {
        String email = normalizar(r.email());
        Fallos f = fallos.get(email);
        if (f != null && f.bloqueadoHasta() != null && Instant.now().isBefore(f.bloqueadoHasta())) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Demasiados intentos. Espera unos minutos o recupera tu contraseña.");
        }
        Usuario u = usuarios.findByEmail(email).orElse(null);
        boolean ok = encoder.matches(r.password(), u != null ? u.getPasswordHash() : hashFalso);
        if (u == null || !ok) {
            registrarFallo(email);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Email o contraseña incorrectos.");
        }
        fallos.remove(email);
        return nuevaSesion(u);
    }

    @Transactional
    public void logout(String cabecera) {
        String crudo = extraer(cabecera);
        if (crudo != null) tokens.borrarPorHash(huella(crudo));
    }

    // ---------------------------------------------------------------- quién es quién

    /** Usuario de la cabecera Authorization, o vacío si no hay sesión válida. */
    @Transactional(readOnly = true)
    public Optional<Usuario> usuarioDe(String cabecera) {
        String crudo = extraer(cabecera);
        if (crudo == null) return Optional.empty();
        return tokens.buscar(huella(crudo), TokenSesion.SESION)
                .filter(t -> t.getExpira().isAfter(Instant.now()))
                .map(TokenSesion::getUsuario);
    }

    public Usuario exigir(String cabecera) {
        return usuarioDe(cabecera).orElseThrow(
                () -> new ApiException(HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar."));
    }

    // ---------------------------------------------------------------- perfil

    @Transactional(readOnly = true)
    public UsuarioDto perfil(Usuario u) {
        return aDto(cargar(u));
    }

    @Transactional
    public UsuarioDto actualizarPerfil(Usuario sesion, PerfilRequest r) {
        Usuario u = cargar(sesion);
        u.setNombre(r.nombre().trim());
        u.setApellidos(limpiar(r.apellidos()));
        u.setTelefono(limpiar(r.telefono()));
        u.setMarketing(r.marketing());
        return aDto(usuarios.save(u));
    }

    /** Cambia la contraseña, cierra el resto de sesiones y devuelve una sesión nueva. */
    @Transactional
    public SesionDto cambiarPassword(Usuario sesion, CambioPasswordRequest r) {
        Usuario u = cargar(sesion);
        if (!encoder.matches(r.actual(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña actual no es correcta.");
        }
        u.setPasswordHash(encoder.encode(r.nueva()));
        usuarios.save(u);
        tokens.borrarDeUsuario(u.getId());
        return nuevaSesion(u);
    }

    /** Borra la cuenta y sus datos personales. Los pedidos se conservan sin vínculo a la clienta. */
    @Transactional
    public void darDeBaja(Usuario sesion, BajaRequest r) {
        Usuario u = cargar(sesion);
        if (!encoder.matches(r.password(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña no es correcta.");
        }
        direcciones.borrarDeUsuario(u.getId());
        pedidos.desvincular(u.getId());
        opiniones.borrarDeUsuario(u.getId());
        tokens.borrarDeUsuario(u.getId());
        usuarios.delete(u);
        log.info("Cuenta eliminada: {}", u.getEmail());
    }

    // ---------------------------------------------------------------- recuperar contraseña

    /**
     * Genera el enlace de recuperación. Todavía no hay servicio de email conectado, así que el enlace
     * se escribe en el registro del servidor; al conectar el correo solo hay que enviarlo desde aquí.
     * La respuesta es siempre la misma, exista o no la cuenta.
     */
    @Transactional
    public void recuperar(RecuperarRequest r) {
        usuarios.findByEmail(normalizar(r.email())).ifPresent(u -> {
            tokens.borrarDeUsuarioYTipo(u.getId(), TokenSesion.RECUPERACION);
            String crudo = nuevoToken();
            tokens.save(new TokenSesion(huella(crudo), u, TokenSesion.RECUPERACION, Instant.now().plus(VIDA_RECUPERACION)));
            String base = tienda.urlPublica().replaceAll("/+$", "");
            log.warn("RECUPERAR CONTRASEÑA de {} (sin servicio de email): {}/restablecer?token={}", u.getEmail(), base, crudo);
        });
    }

    @Transactional
    public void restablecer(RestablecerRequest r) {
        TokenSesion t = tokens.buscar(huella(r.token()), TokenSesion.RECUPERACION)
                .filter(x -> x.getExpira().isAfter(Instant.now()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                        "El enlace ha caducado o ya se ha usado. Pide uno nuevo."));
        Usuario u = cargar(t.getUsuario());
        u.setPasswordHash(encoder.encode(r.password()));
        usuarios.save(u);
        tokens.borrarDeUsuario(u.getId());
        fallos.remove(u.getEmail());
    }

    // ---------------------------------------------------------------- direcciones

    @Transactional(readOnly = true)
    public List<DireccionDto> direcciones(Usuario u) {
        return direcciones.findByUsuarioIdOrderByPrincipalDescIdAsc(u.getId()).stream().map(CuentaService::aDto).toList();
    }

    @Transactional
    public DireccionDto crearDireccion(Usuario sesion, DireccionRequest r) {
        Usuario u = cargar(sesion);
        long total = direcciones.countByUsuarioId(u.getId());
        if (total >= MAX_DIRECCIONES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Puedes guardar hasta " + MAX_DIRECCIONES + " direcciones.");
        }
        Direccion d = new Direccion();
        d.setUsuario(u);
        volcar(d, r);
        d.setPrincipal(r.principal() || total == 0);
        d = direcciones.saveAndFlush(d);
        if (d.isPrincipal()) dejarSoloPrincipal(u.getId(), d.getId());
        return aDto(d);
    }

    @Transactional
    public DireccionDto actualizarDireccion(Usuario u, Long id, DireccionRequest r) {
        Direccion d = direcciones.findByIdAndUsuarioId(id, u.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No encontramos esa dirección."));
        volcar(d, r);
        if (r.principal()) d.setPrincipal(true);
        d = direcciones.saveAndFlush(d);
        if (d.isPrincipal()) dejarSoloPrincipal(u.getId(), d.getId());
        return aDto(d);
    }

    @Transactional
    public void borrarDireccion(Usuario u, Long id) {
        Direccion d = direcciones.findByIdAndUsuarioId(id, u.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No encontramos esa dirección."));
        boolean eraPrincipal = d.isPrincipal();
        direcciones.delete(d);
        direcciones.flush();
        if (eraPrincipal) {
            direcciones.findByUsuarioIdOrderByPrincipalDescIdAsc(u.getId()).stream().findFirst().ifPresent(n -> {
                n.setPrincipal(true);
                direcciones.save(n);
            });
        }
    }

    // ---------------------------------------------------------------- utilidades

    private void dejarSoloPrincipal(Long usuarioId, Long principalId) {
        for (Direccion o : direcciones.findByUsuarioIdOrderByPrincipalDescIdAsc(usuarioId)) {
            boolean debe = o.getId().equals(principalId);
            if (o.isPrincipal() != debe) {
                o.setPrincipal(debe);
                direcciones.save(o);
            }
        }
    }

    private static void volcar(Direccion d, DireccionRequest r) {
        d.setNombre(r.nombre().trim());
        d.setDireccion(r.direccion().trim());
        d.setCp(r.cp().trim());
        d.setCiudad(r.ciudad().trim());
        d.setProvincia(r.provincia().trim());
        d.setTelefono(limpiar(r.telefono()));
    }

    private SesionDto nuevaSesion(Usuario u) {
        tokens.borrarCaducados(Instant.now());
        String crudo = nuevoToken();
        tokens.save(new TokenSesion(huella(crudo), u, TokenSesion.SESION, Instant.now().plus(VIDA_SESION)));
        return new SesionDto(crudo, aDto(u));
    }

    private Usuario cargar(Usuario u) {
        return usuarios.findById(u.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar."));
    }

    private void registrarFallo(String email) {
        if (fallos.size() > 10_000) fallos.clear();
        fallos.merge(email, new Fallos(1, null), (a, b) -> {
            int n = a.veces() + 1;
            return n >= MAX_FALLOS ? new Fallos(0, Instant.now().plus(BLOQUEO)) : new Fallos(n, null);
        });
    }

    private static String extraer(String cabecera) {
        if (cabecera == null || !cabecera.startsWith("Bearer ")) return null;
        String t = cabecera.substring(7).trim();
        return t.isEmpty() || t.length() > 100 ? null : t;
    }

    private static String nuevoToken() {
        byte[] b = new byte[32];
        RANDOM.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    private static String huella(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String normalizar(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    static UsuarioDto aDto(Usuario u) {
        return new UsuarioDto(u.getId(), u.getNombre(), u.getApellidos(), u.getEmail(), u.getTelefono(),
                u.isMarketing(), u.getRol(), u.getCreadoEn());
    }

    static DireccionDto aDto(Direccion d) {
        return new DireccionDto(d.getId(), d.getNombre(), d.getDireccion(), d.getCp(), d.getCiudad(),
                d.getProvincia(), d.getTelefono(), d.isPrincipal());
    }
}
