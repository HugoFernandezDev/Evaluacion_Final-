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
import pe.edu.vallegrande.agropacayales.dto.request.ActivityDetailRequestDto;
import pe.edu.vallegrande.agropacayales.dto.request.CropActivityRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.ActivityDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.CropActivityResponseDto;
import pe.edu.vallegrande.agropacayales.service.CropActivityService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@WebFluxTest(controllers = CropActivityRest.class)
@ContextConfiguration(classes = AgroPacayalesApplication.class)
class CropActivityRestTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private CropActivityService activityService;

    private CropActivityResponseDto mockResponse;
    private CropActivityRequestDto mockRequest;

    @BeforeEach
    void setUp() {
        this.mockResponse = buildMockResponse();
        this.mockRequest = buildMockRequest();
    }

    private CropActivityResponseDto buildMockResponse() {
        ActivityDetailResponseDto detailResponse = ActivityDetailResponseDto.builder()
                .detailId(1L)
                .supplyId("65f000000000000000000001")
                .supplyName("Urea Agrícola")
                .quantity(5)
                .unitPrice(new BigDecimal("85.50"))
                .subtotal(new BigDecimal("427.50"))
                .build();
        return CropActivityResponseDto.builder()
                .activityId(10L)
                .cropId(1L)
                .cropName("Palta Hass Lote A")
                .activityType("Fertilización")
                .description("Aplicación de fertilizante foliar")
                .activityDate(LocalDateTime.now())
                .totalCost(new BigDecimal("427.50"))
                .status(true)
                .completed(false)
                .details(List.of(detailResponse))
                .build();
    }

    private CropActivityRequestDto buildMockRequest() {
        return CropActivityRequestDto.builder()
                .cropId(1L)
                .activityType("Fertilización")
                .description("Aplicación de fertilizante foliar")
                .details(List.of(
                        ActivityDetailRequestDto.builder()
                                .supplyId("65f000000000000000000001")
                                .quantity(5)
                                .build()))
                .build();
    }

    @Test
    @DisplayName("GET /api/actividades-cultivos debe retornar 200 y Flux con cabecera y detalle")
    void findAllShouldReturnOk() {
        when(activityService.findAll()).thenReturn(Flux.just(mockResponse));

        webTestClient.get()
                .uri("/api/actividades-cultivos")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$[0].idActividad").isEqualTo(10)
                .jsonPath("$[0].tipoActividad").isEqualTo("Fertilización")
                .jsonPath("$[0].detalles[0].nombreInsumo").isEqualTo("Urea Agrícola");
    }

    @Test
    @DisplayName("GET /api/actividades-cultivos/{id} debe retornar 200 y Mono de cabecera y detalle")
    void findByIdShouldReturnOk() {
        when(activityService.findById(10L)).thenReturn(Mono.just(mockResponse));

        webTestClient.get()
                .uri("/api/actividades-cultivos/10")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.idActividad").isEqualTo(10)
                .jsonPath("$.costoTotal").isEqualTo(427.50);
    }

    @Test
    @DisplayName("POST /api/actividades-cultivos debe registrar cabecera y detalles retornando 201")
    void createShouldReturnCreated() {
        when(activityService.create(any(CropActivityRequestDto.class))).thenReturn(Mono.just(mockResponse));

        webTestClient.post()
                .uri("/api/actividades-cultivos")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(mockRequest)
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.idActividad").isEqualTo(10);
    }

    @Test
    @DisplayName("PUT /api/actividades-cultivos/{id} debe actualizar cabecera y detalles retornando 200")
    void updateShouldReturnOk() {
        when(activityService.update(eq(10L), any(CropActivityRequestDto.class))).thenReturn(Mono.just(mockResponse));

        webTestClient.put()
                .uri("/api/actividades-cultivos/10")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(mockRequest)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.idActividad").isEqualTo(10);
    }
}
