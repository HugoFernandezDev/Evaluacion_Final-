package pe.edu.vallegrande.agropacayales.rest;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.WebFluxTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.reactive.server.WebTestClient;
import pe.edu.vallegrande.agropacayales.AgroPacayalesApplication;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.service.SupplyService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@WebFluxTest(controllers = SupplyRest.class)
@ContextConfiguration(classes = AgroPacayalesApplication.class)
class SupplyRestTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private SupplyService supplyService;

    private Supply supplyMock;

    @BeforeEach
    void setUp() {
        supplyMock = Supply.builder()
                .id("64fa3b1234567890abcdef34")
                .name("Urea")
                .description("Fertilizante nitrogenado")
                .price(new BigDecimal("85.50"))
                .stock(150)
                .measurementUnit("kg")
                .supplyType("FERTILIZANTE")
                .supplier("Fertisur")
                .presentation("Saco 50kg")
                .status(true)
                .build();
    }

    @Test
    @DisplayName("GET /api/insumos debe retornar Flux con status 200")
    void findAllShouldReturnOkAndFlux() {
        when(supplyService.findAll()).thenReturn(Flux.just(supplyMock));

        webTestClient.get()
                .uri("/api/insumos")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBodyList(Supply.class)
                .hasSize(1)
                .contains(supplyMock);
    }

    @Test
    @DisplayName("GET /api/insumos/{id} debe retornar Mono con status 200")
    void findByIdWhenExistsShouldReturnOk() {
        when(supplyService.findById("64fa3b1234567890abcdef34")).thenReturn(Mono.just(supplyMock));

        webTestClient.get()
                .uri("/api/insumos/64fa3b1234567890abcdef34")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.id").isEqualTo("64fa3b1234567890abcdef34")
                .jsonPath("$.nombre").isEqualTo("Urea");
    }

    @Test
    @DisplayName("POST /api/insumos debe retornar 201 Created")
    void createValidSupplyShouldReturnCreated() {
        when(supplyService.create(any(Supply.class))).thenReturn(Mono.just(supplyMock));

        webTestClient.post()
                .uri("/api/insumos")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(supplyMock)
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.id").isEqualTo("64fa3b1234567890abcdef34")
                .jsonPath("$.nombre").isEqualTo("Urea");
    }

    @Test
    @DisplayName("PUT /api/insumos/{id} debe retornar 200 OK")
    void updateValidSupplyShouldReturnOk() {
        when(supplyService.update(eq("64fa3b1234567890abcdef34"), any(Supply.class))).thenReturn(Mono.just(supplyMock));

        webTestClient.put()
                .uri("/api/insumos/64fa3b1234567890abcdef34")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(supplyMock)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.id").isEqualTo("64fa3b1234567890abcdef34");
    }

    @Test
    @DisplayName("PATCH /api/insumos/{id}/eliminar debe retornar 200 OK")
    void deleteExistingSupplyShouldReturnOk() {
        supplyMock.setStatus(false);
        when(supplyService.delete("64fa3b1234567890abcdef34")).thenReturn(Mono.just(supplyMock));

        webTestClient.patch()
                .uri("/api/insumos/64fa3b1234567890abcdef34/eliminar")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.estado").isEqualTo(false);
    }

    @Test
    @DisplayName("PATCH /api/insumos/{id}/restaurar debe retornar 200 OK")
    void restoreExistingSupplyShouldReturnOk() {
        supplyMock.setStatus(true);
        when(supplyService.restore("64fa3b1234567890abcdef34")).thenReturn(Mono.just(supplyMock));

        webTestClient.patch()
                .uri("/api/insumos/64fa3b1234567890abcdef34/restaurar")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.estado").isEqualTo(true);
    }
}
