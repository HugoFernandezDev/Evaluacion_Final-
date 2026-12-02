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
import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.service.PlotService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@WebFluxTest(controllers = PlotRest.class)
@ContextConfiguration(classes = AgroPacayalesApplication.class)
class PlotRestTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private PlotService plotService;

    private Plot plotMock;

    @BeforeEach
    void setUp() {
        plotMock = Plot.builder()
                .id("64fa3b1234567890abcdef56")
                .name("Parcela Norte 1")
                .location("Sector A - Lote 1")
                .areaHectares(new BigDecimal("12.50"))
                .soilType("Arcilloso")
                .responsible("Juan Perez")
                .irrigationStatus("Completo")
                .lastPlantingDate(LocalDate.of(2024, 5, 10))
                .estimatedProduction("50 toneladas")
                .currentCrop("Maiz")
                .observations("Suelo con buena retención")
                .inUse(false)
                .status(true)
                .build();
    }

    @Test
    @DisplayName("GET /api/parcelas debe retornar Flux con status 200")
    void findAllShouldReturnOkAndFlux() {
        when(plotService.findAll()).thenReturn(Flux.just(plotMock));

        webTestClient.get()
                .uri("/api/parcelas")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBodyList(Plot.class)
                .hasSize(1)
                .contains(plotMock);
    }

    @Test
    @DisplayName("GET /api/parcelas/{id} debe retornar Mono con status 200")
    void findByIdWhenExistsShouldReturnOk() {
        when(plotService.findById("64fa3b1234567890abcdef56")).thenReturn(Mono.just(plotMock));

        webTestClient.get()
                .uri("/api/parcelas/64fa3b1234567890abcdef56")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.id").isEqualTo("64fa3b1234567890abcdef56")
                .jsonPath("$.nombre").isEqualTo("Parcela Norte 1");
    }

    @Test
    @DisplayName("POST /api/parcelas debe retornar 201 Created")
    void createValidPlotShouldReturnCreated() {
        when(plotService.create(any(Plot.class))).thenReturn(Mono.just(plotMock));

        webTestClient.post()
                .uri("/api/parcelas")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(plotMock)
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.id").isEqualTo("64fa3b1234567890abcdef56")
                .jsonPath("$.nombre").isEqualTo("Parcela Norte 1");
    }

    @Test
    @DisplayName("PUT /api/parcelas/{id} debe retornar 200 OK")
    void updateValidPlotShouldReturnOk() {
        when(plotService.update(eq("64fa3b1234567890abcdef56"), any(Plot.class))).thenReturn(Mono.just(plotMock));

        webTestClient.put()
                .uri("/api/parcelas/64fa3b1234567890abcdef56")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(plotMock)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.id").isEqualTo("64fa3b1234567890abcdef56");
    }

    @Test
    @DisplayName("PATCH /api/parcelas/{id}/eliminar debe retornar 200 OK")
    void deleteExistingPlotShouldReturnOk() {
        plotMock.setStatus(false);
        when(plotService.delete("64fa3b1234567890abcdef56")).thenReturn(Mono.just(plotMock));

        webTestClient.patch()
                .uri("/api/parcelas/64fa3b1234567890abcdef56/eliminar")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.estado").isEqualTo(false);
    }

    @Test
    @DisplayName("PATCH /api/parcelas/{id}/restaurar debe retornar 200 OK")
    void restoreExistingPlotShouldReturnOk() {
        plotMock.setStatus(true);
        when(plotService.restore("64fa3b1234567890abcdef56")).thenReturn(Mono.just(plotMock));

        webTestClient.patch()
                .uri("/api/parcelas/64fa3b1234567890abcdef56/restaurar")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.estado").isEqualTo(true);
    }
}
