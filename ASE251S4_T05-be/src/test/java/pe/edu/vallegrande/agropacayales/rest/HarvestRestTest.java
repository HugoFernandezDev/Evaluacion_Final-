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
import pe.edu.vallegrande.agropacayales.dto.request.HarvestDetailRequestDto;
import pe.edu.vallegrande.agropacayales.dto.request.HarvestRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.HarvestDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.HarvestResponseDto;
import pe.edu.vallegrande.agropacayales.service.HarvestService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@WebFluxTest(controllers = HarvestRest.class)
@ContextConfiguration(classes = AgroPacayalesApplication.class)
class HarvestRestTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private HarvestService harvestService;

    private HarvestResponseDto mockResponse;
    private HarvestRequestDto mockRequest;

    @BeforeEach
    void setUp() {
        this.mockResponse = buildMockResponse();
        this.mockRequest = buildMockRequest();
    }

    private HarvestResponseDto buildMockResponse() {
        HarvestDetailResponseDto detailResponse = HarvestDetailResponseDto.builder()
                .harvestDetailId(1)
                .cropId(1)
                .optimalKilos(new BigDecimal("950.00"))
                .shrinkageKilos(new BigDecimal("50.00"))
                .totalKilos(new BigDecimal("1000.00"))
                .build();
        return HarvestResponseDto.builder()
                .harvestId(5)
                .responsible("Responsable Campo")
                .harvestDate(LocalDate.of(2026, 3, 20))
                .status(true)
                .createdAt(LocalDateTime.now())
                .details(List.of(detailResponse))
                .build();
    }

    private HarvestRequestDto buildMockRequest() {
        return HarvestRequestDto.builder()
                .responsible("Responsable Campo")
                .harvestDate(LocalDate.of(2026, 3, 20))
                .details(List.of(
                        HarvestDetailRequestDto.builder()
                                .cropId(1)
                                .optimalKilos(new BigDecimal("950.00"))
                                .shrinkageKilos(new BigDecimal("50.00"))
                                .build()))
                .build();
    }

    @Test
    @DisplayName("GET /api/harvest debe retornar 200 y Flux con cabecera y detalles")
    void findAllShouldReturnOk() {
        when(harvestService.findAll()).thenReturn(Flux.just(mockResponse));

        webTestClient.get()
                .uri("/api/harvest")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$[0].idHarvest").isEqualTo(5)
                .jsonPath("$[0].responsable").isEqualTo("Responsable Campo")
                .jsonPath("$[0].detalles[0].totalKilos").isEqualTo(1000.00);
    }

    @Test
    @DisplayName("GET /api/harvest/{id} debe retornar 200 y Mono con cabecera y detalles")
    void findByIdShouldReturnOk() {
        when(harvestService.findById(5)).thenReturn(Mono.just(mockResponse));

        webTestClient.get()
                .uri("/api/harvest/5")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.idHarvest").isEqualTo(5)
                .jsonPath("$.responsable").isEqualTo("Responsable Campo");
    }

    @Test
    @DisplayName("POST /api/harvest debe registrar y retornar 201 Created")
    void createShouldReturnCreated() {
        when(harvestService.create(any(HarvestRequestDto.class))).thenReturn(Mono.just(mockResponse));

        webTestClient.post()
                .uri("/api/harvest")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(mockRequest)
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.idHarvest").isEqualTo(5);
    }

    @Test
    @DisplayName("PUT /api/harvest/{id} debe actualizar y retornar 200 OK")
    void updateShouldReturnOk() {
        when(harvestService.update(eq(5), any(HarvestRequestDto.class))).thenReturn(Mono.just(mockResponse));

        webTestClient.put()
                .uri("/api/harvest/5")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(mockRequest)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.idHarvest").isEqualTo(5);
    }
}
