package com.tienda.ropa;

import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Pruebas del flujo de pago en modo demo (sin clave de Stripe). */
@SpringBootTest(properties = {"stripe.secret-key=", "stripe.webhook-secret="})
@AutoConfigureMockMvc
class PagoControllerTest {

    @Autowired
    MockMvc mvc;

    @Test
    void laTiendaIndicaQueElPagoEstaEnModoDemo() throws Exception {
        mvc.perform(get("/api/tienda"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagoDemo").value(true))
                .andExpect(jsonPath("$.costeEnvio").value(4.95))
                .andExpect(jsonPath("$.whatsapp").value("34608621647"))
                .andExpect(jsonPath("$.categorias[3]").value("Complementos"));
    }

    @Test
    void losDatosDeLaTiendaLleganEnUtf8() throws Exception {
        String json = mvc.perform(get("/api/tienda")).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertEquals("Avenida de la Viñuela, 10 y 12", JsonPath.read(json, "$.direccion"));
    }

    @Test
    void checkoutDemoCalculaElTotalEnElServidor() throws Exception {
        // Producto 2 (32,90 €) x2 + envío 4,95 € = 70,75 €
        String cuerpo = """
                {"lineas":[{"productoId":2,"talla":"M","color":"Beige","cantidad":2}]}
                """;
        String respuesta = mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value(startsWith("http://localhost:4210/pedido/confirmado?session_id=demo_MM-")))
                .andReturn().getResponse().getContentAsString();

        String url = JsonPath.read(respuesta, "$.url");
        String sesion = url.substring(url.indexOf("session_id=") + "session_id=".length());

        mvc.perform(get("/api/pagos/sesion/" + sesion))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("pagado"))
                .andExpect(jsonPath("$.demo").value(true))
                .andExpect(jsonPath("$.total").value(70.75));
    }

    @Test
    void rechazaTallasQueNoExisten() throws Exception {
        String cuerpo = """
                {"lineas":[{"productoId":2,"talla":"9XL","color":"Beige","cantidad":1}]}
                """;
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
    }

    @Test
    void rechazaProductosInexistentesYCantidadesAbsurdas() throws Exception {
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lineas\":[{\"productoId\":999,\"talla\":\"M\",\"color\":\"Negro\",\"cantidad\":1}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lineas\":[{\"productoId\":2,\"talla\":\"M\",\"color\":\"Beige\",\"cantidad\":500}]}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON).content("{\"lineas\":[]}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void noSePuedeComprarMasDelStock() throws Exception {
        // Producto 15 (bota slouchy): 2 unidades en cada talla
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lineas\":[{\"productoId\":15,\"talla\":\"38\",\"color\":\"Marrón chocolate\",\"cantidad\":3}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("Solo quedan 2 unidades")));
        // Repartido en dos líneas de la misma talla también cuenta
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lineas\":[{\"productoId\":15,\"talla\":\"38\",\"color\":\"Marrón chocolate\",\"cantidad\":2},"
                                + "{\"productoId\":15,\"talla\":\"38\",\"color\":\"Marrón chocolate\",\"cantidad\":1}]}"))
                .andExpect(status().isBadRequest());
        // Justo el stock disponible sí se puede
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lineas\":[{\"productoId\":15,\"talla\":\"38\",\"color\":\"Marrón chocolate\",\"cantidad\":2}]}"))
                .andExpect(status().isOk());
    }

    @Test
    void sesionesDesconocidasDevuelven404() throws Exception {
        mvc.perform(get("/api/pagos/sesion/demo_no-existe")).andExpect(status().isNotFound());
        mvc.perform(get("/api/pagos/sesion/cualquier-cosa")).andExpect(status().isNotFound());
    }

    @Test
    void webhookSinSecretoNoSeProcesa() throws Exception {
        mvc.perform(post("/api/pagos/webhook").content("{}").header("Stripe-Signature", "t=1,v1=x"))
                .andExpect(status().isServiceUnavailable());
    }

    @Test
    void productosRelacionados() throws Exception {
        mvc.perform(get("/api/productos/15/relacionados"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].categoria").value("Calzado"));
    }
}
