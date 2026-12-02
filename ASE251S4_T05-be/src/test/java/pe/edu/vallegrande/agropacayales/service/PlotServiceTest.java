package pe.edu.vallegrande.agropacayales.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.repository.mongo.PlotRepository;
import pe.edu.vallegrande.agropacayales.service.impl.PlotServiceImpl;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PlotServiceTest {

    @Mock
    private PlotRepository plotRepository;

    @InjectMocks
    private PlotServiceImpl plotService;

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
    @DisplayName("Listar todas las parcelas debe retornar un Flux")
    void findAllShouldReturnFlux() {
        when(plotRepository.findAll()).thenReturn(Flux.just(plotMock));

        StepVerifier.create(plotService.findAll())
                .expectNextMatches(plot -> "Parcela Norte 1".equals(plot.getName()))
                .verifyComplete();
    }

    @Test
    @DisplayName("Crear parcela válida debe guardarla en MongoDB")
    void createValidPlotShouldSave() {
        when(plotRepository.existsByNameIgnoreCase(anyString())).thenReturn(Mono.just(false));
        when(plotRepository.save(any(Plot.class))).thenReturn(Mono.just(plotMock));

        StepVerifier.create(plotService.create(plotMock))
                .expectNext(plotMock)
                .verifyComplete();
    }

    @Test
    @DisplayName("Crear parcela con nombre duplicado debe lanzar BusinessValidationException")
    void createDuplicateNameShouldThrowError() {
        when(plotRepository.existsByNameIgnoreCase(anyString())).thenReturn(Mono.just(true));

        StepVerifier.create(plotService.create(plotMock))
                .expectError(BusinessValidationException.class)
                .verify();
    }

    @Test
    @DisplayName("Eliminar parcela existente debe desactivarla")
    void deleteExistingPlotShouldDeactivate() {
        when(plotRepository.findById("64fa3b1234567890abcdef56")).thenReturn(Mono.just(plotMock));
        when(plotRepository.save(any(Plot.class))).thenAnswer(invocation -> Mono.just(invocation.getArgument(0)));

        StepVerifier.create(plotService.delete("64fa3b1234567890abcdef56"))
                .expectNextMatches(plot -> Boolean.FALSE.equals(plot.getStatus()) && plot.getDeletedAt() != null)
                .verifyComplete();
    }

    @Test
    @DisplayName("Restaurar parcela existente debe activarla")
    void restoreExistingPlotShouldActivate() {
        plotMock.setStatus(false);
        when(plotRepository.findById("64fa3b1234567890abcdef56")).thenReturn(Mono.just(plotMock));
        when(plotRepository.save(any(Plot.class))).thenAnswer(invocation -> Mono.just(invocation.getArgument(0)));

        StepVerifier.create(plotService.restore("64fa3b1234567890abcdef56"))
                .expectNextMatches(plot -> Boolean.TRUE.equals(plot.getStatus()) && plot.getRestoredAt() != null)
                .verifyComplete();
    }
}
