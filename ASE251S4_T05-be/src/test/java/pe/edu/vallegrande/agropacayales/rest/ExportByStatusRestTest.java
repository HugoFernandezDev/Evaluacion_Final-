package pe.edu.vallegrande.agropacayales.rest;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.WebFluxTest;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.reactive.server.WebTestClient;
import pe.edu.vallegrande.agropacayales.AgroPacayalesApplication;
import pe.edu.vallegrande.agropacayales.service.PlotService;
import pe.edu.vallegrande.agropacayales.service.SupplyService;
import pe.edu.vallegrande.agropacayales.service.UserService;
import pe.edu.vallegrande.agropacayales.util.ExportStatus;
import reactor.core.publisher.Mono;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@WebFluxTest(controllers = {SupplyRest.class, UserRest.class, PlotRest.class})
@ContextConfiguration(classes = AgroPacayalesApplication.class)
class ExportByStatusRestTest {

    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final byte[] SAMPLE_FILE = {1, 2, 3, 4};

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private SupplyService supplyService;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private PlotService plotService;

    @BeforeEach
    void setUp() {
        when(supplyService.exportExcel(any(ExportStatus.class))).thenReturn(Mono.just(SAMPLE_FILE));
        when(supplyService.exportPdf(any(ExportStatus.class))).thenReturn(Mono.just(SAMPLE_FILE));
        when(userService.exportExcel(any(ExportStatus.class))).thenReturn(Mono.just(SAMPLE_FILE));
        when(userService.exportPdf(any(ExportStatus.class))).thenReturn(Mono.just(SAMPLE_FILE));
        when(plotService.exportExcel(any(ExportStatus.class))).thenReturn(Mono.just(SAMPLE_FILE));
        when(plotService.exportPdf(any(ExportStatus.class))).thenReturn(Mono.just(SAMPLE_FILE));
    }

    @ParameterizedTest(name = "{0}/exportar/excel?estado={1}")
    @CsvSource({
            "insumos,activos", "insumos,inactivos", "insumos,todos",
            "usuarios,activos", "usuarios,inactivos", "usuarios,todos",
            "parcelas,activos", "parcelas,inactivos", "parcelas,todos"})
    @DisplayName("GET exportar/excel?estado=... descarga un .xlsx con el estado pedido")
    void exportExcelByStatus(String masterName, String statusValue) {
        webTestClient.get().uri("/api/" + masterName + "/exportar/excel?estado=" + statusValue)
                .exchange()
                .expectStatus().isOk()
                .expectHeader().contentType(XLSX)
                .expectHeader().valueEquals("Content-Disposition",
                        "attachment; filename=" + masterName + "_" + statusValue + ".xlsx")
                .expectBody(byte[].class).isEqualTo(SAMPLE_FILE);

        ExportStatus exportFilter = ExportStatus.from(statusValue);
        switch (masterName) {
            case "insumos" -> verify(supplyService).exportExcel(eq(exportFilter));
            case "usuarios" -> verify(userService).exportExcel(eq(exportFilter));
            default -> verify(plotService).exportExcel(eq(exportFilter));
        }
    }

    @ParameterizedTest(name = "{0}/exportar/pdf?estado={1}")
    @CsvSource({
            "insumos,activos", "insumos,inactivos", "insumos,todos",
            "usuarios,activos", "usuarios,inactivos", "usuarios,todos",
            "parcelas,activos", "parcelas,inactivos", "parcelas,todos"})
    @DisplayName("GET exportar/pdf?estado=... descarga un .pdf con el estado pedido")
    void exportPdfByStatus(String masterName, String statusValue) {
        webTestClient.get().uri("/api/" + masterName + "/exportar/pdf?estado=" + statusValue)
                .exchange()
                .expectStatus().isOk()
                .expectHeader().contentType("application/pdf")
                .expectHeader().valueEquals("Content-Disposition",
                        "attachment; filename=" + masterName + "_" + statusValue + ".pdf")
                .expectBody(byte[].class).isEqualTo(SAMPLE_FILE);

        ExportStatus exportFilter = ExportStatus.from(statusValue);
        switch (masterName) {
            case "insumos" -> verify(supplyService).exportPdf(eq(exportFilter));
            case "usuarios" -> verify(userService).exportPdf(eq(exportFilter));
            default -> verify(plotService).exportPdf(eq(exportFilter));
        }
    }

    @ParameterizedTest(name = "{0}/exportar/excel sin estado usa todos por defecto")
    @CsvSource({"insumos", "usuarios", "parcelas"})
    @DisplayName("GET exportar/excel sin parámetro estado descarga todos los registros")
    void exportExcelDefaultAll(String masterName) {
        webTestClient.get().uri("/api/" + masterName + "/exportar/excel")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().contentType(XLSX)
                .expectHeader().valueEquals("Content-Disposition",
                        "attachment; filename=" + masterName + "_todos.xlsx")
                .expectBody(byte[].class).isEqualTo(SAMPLE_FILE);
    }

    @ParameterizedTest(name = "{0} con estado inválido responde 400")
    @CsvSource({"insumos", "usuarios", "parcelas"})
    @DisplayName("Un estado distinto de activos, inactivos o todos responde 400 sin generar el archivo")
    void invalidStatusShouldReturnBadRequest(String masterName) {
        webTestClient.get().uri("/api/" + masterName + "/exportar/excel?estado=borrados")
                .exchange()
                .expectStatus().isBadRequest()
                .expectBody()
                .jsonPath("$.message").value(message -> assertTrue(
                        message.toString().contains("activos, inactivos o todos")));

        verify(supplyService, never()).exportExcel(any(ExportStatus.class));
        verify(userService, never()).exportExcel(any(ExportStatus.class));
        verify(plotService, never()).exportExcel(any(ExportStatus.class));
    }
}
