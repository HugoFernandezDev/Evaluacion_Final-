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
import pe.edu.vallegrande.agropacayales.dto.request.WorkerAssignmentDetailRequestDto;
import pe.edu.vallegrande.agropacayales.dto.request.WorkerAssignmentRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentDetailResponseDto;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentResponseDto;
import pe.edu.vallegrande.agropacayales.service.WorkerAssignmentService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@WebFluxTest(controllers = WorkerAssignmentRest.class)
@ContextConfiguration(classes = AgroPacayalesApplication.class)
class WorkerAssignmentRestTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private WorkerAssignmentService assignmentService;

    private WorkerAssignmentResponseDto mockResponse;
    private WorkerAssignmentRequestDto mockRequest;

    @BeforeEach
    void setUp() {
        this.mockResponse = buildMockResponse();
        this.mockRequest = buildMockRequest();
    }

    private WorkerAssignmentResponseDto buildMockResponse() {
        WorkerAssignmentDetailResponseDto detailResponse = WorkerAssignmentDetailResponseDto.builder()
                .workerAssignmentDetailId(1L)
                .userId("65f000000000000000000009")
                .userFullName("Operario Principal")
                .laborCost(new BigDecimal("120.00"))
                .build();
        return WorkerAssignmentResponseDto.builder()
                .workerAssignmentId(3L)
                .activityId(10L)
                .activityType("Fertilización")
                .cropName("Palta Hass Lote A")
                .assignmentDate(LocalDateTime.now())
                .workedHours(new BigDecimal("8.00"))
                .totalLaborCost(new BigDecimal("120.00"))
                .observation("Jornal completo")
                .status(true)
                .createdAt(LocalDateTime.now())
                .details(List.of(detailResponse))
                .build();
    }

    private WorkerAssignmentRequestDto buildMockRequest() {
        return WorkerAssignmentRequestDto.builder()
                .activityId(10L)
                .workedHours(new BigDecimal("8.00"))
                .observation("Jornal completo")
                .details(List.of(
                        WorkerAssignmentDetailRequestDto.builder()
                                .userId("65f000000000000000000009")
                                .laborCost(new BigDecimal("120.00"))
                                .build()))
                .build();
    }

    @Test
    @DisplayName("GET /api/asignaciones-trabajadores debe retornar 200 y Flux con cabecera y detalle")
    void findAllShouldReturnOk() {
        when(assignmentService.findAll()).thenReturn(Flux.just(mockResponse));

        webTestClient.get()
                .uri("/api/asignaciones-trabajadores")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$[0].idAsignacionCabecera").isEqualTo(3)
                .jsonPath("$[0].detalles[0].nombreCompletoUsuario").isEqualTo("Operario Principal");
    }

    @Test
    @DisplayName("GET /api/asignaciones-trabajadores/{id} debe retornar 200 y Mono con cabecera y detalle")
    void findByIdShouldReturnOk() {
        when(assignmentService.findById(3L)).thenReturn(Mono.just(mockResponse));

        webTestClient.get()
                .uri("/api/asignaciones-trabajadores/3")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.idAsignacionCabecera").isEqualTo(3)
                .jsonPath("$.costoTotalManoObra").isEqualTo(120.00);
    }

    @Test
    @DisplayName("POST /api/asignaciones-trabajadores debe crear y retornar 201 Created")
    void createShouldReturnCreated() {
        when(assignmentService.create(any(WorkerAssignmentRequestDto.class))).thenReturn(Mono.just(mockResponse));

        webTestClient.post()
                .uri("/api/asignaciones-trabajadores")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(mockRequest)
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.idAsignacionCabecera").isEqualTo(3);
    }

    @Test
    @DisplayName("PUT /api/asignaciones-trabajadores/{id} debe editar y retornar 200 OK")
    void updateShouldReturnOk() {
        when(assignmentService.update(eq(3L), any(WorkerAssignmentRequestDto.class))).thenReturn(Mono.just(mockResponse));

        webTestClient.put()
                .uri("/api/asignaciones-trabajadores/3")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(mockRequest)
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.idAsignacionCabecera").isEqualTo(3);
    }
}
