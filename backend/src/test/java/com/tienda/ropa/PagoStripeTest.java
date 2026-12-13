package com.tienda.ropa;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Con una clave de Stripe no válida, la sesión de pago se construye pero Stripe la rechaza:
 * el cliente debe recibir un error controlado (502), nunca un fallo interno.
 */
@SpringBootTest(properties = {"stripe.secret-key=sk_test_clave_invalida", "stripe.webhook-secret=whsec_prueba"})
@AutoConfigureMockMvc
class PagoStripeTest {

    @Autowired
    MockMvc mvc;

    @Test
    void conStripeConfiguradoNoEstaEnModoDemo() throws Exception {
        mvc.perform(get("/api/tienda")).andExpect(jsonPath("$.pagoDemo").value(false));
    }

    @Test
    void errorDeStripeDevuelveMensajeControlado() throws Exception {
        mvc.perform(post("/api/pagos/checkout").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lineas\":[{\"productoId\":11,\"talla\":\"Única\",\"color\":\"Plata\",\"cantidad\":1}]}"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.error").exists());
    }

    @Test
    void webhookConFirmaFalsaSeRechaza() throws Exception {
        mvc.perform(post("/api/pagos/webhook").content("{\"id\":\"evt_1\"}").header("Stripe-Signature", "t=1,v1=falsa"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/pagos/webhook").content("{\"id\":\"evt_1\"}"))
                .andExpect(status().isBadRequest());
    }
}
