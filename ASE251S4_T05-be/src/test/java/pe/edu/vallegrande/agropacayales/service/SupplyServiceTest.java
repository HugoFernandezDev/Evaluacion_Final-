package pe.edu.vallegrande.agropacayales.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.repository.mongo.SupplyRepository;
import pe.edu.vallegrande.agropacayales.service.impl.SupplyServiceImpl;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;

import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SupplyServiceTest {

    @Mock
    private SupplyRepository supplyRepository;

    @InjectMocks
    private SupplyServiceImpl supplyService;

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
    @DisplayName("Listar todos los insumos debe retornar un Flux")
    void findAllShouldReturnFlux() {
        when(supplyRepository.findAll()).thenReturn(Flux.just(supplyMock));

        StepVerifier.create(supplyService.findAll())
                .expectNextMatches(supply -> "Urea".equals(supply.getName())
                        && "FERTILIZANTE".equals(supply.getSupplyType()))
                .verifyComplete();
    }

    @Test
    @DisplayName("Crear insumo válido debe guardarlo en MongoDB")
    void createValidSupplyShouldSave() {
        when(supplyRepository.existsByNameIgnoreCaseAndStatusTrue(anyString())).thenReturn(Mono.just(false));
        when(supplyRepository.save(any(Supply.class))).thenReturn(Mono.just(supplyMock));

        StepVerifier.create(supplyService.create(supplyMock))
                .expectNext(supplyMock)
                .verifyComplete();
    }

    @Test
    @DisplayName("Crear insumo con tipo no permitido debe lanzar BusinessValidationException")
    void createInvalidTypeShouldThrowError() {
        supplyMock.setSupplyType("TIPO_DESCONOCIDO");

        StepVerifier.create(supplyService.create(supplyMock))
                .expectError(BusinessValidationException.class)
                .verify();
    }

    @Test
    @DisplayName("Eliminar insumo con stock remanente > 0 debe lanzar BusinessValidationException")
    void deleteWithRemainingStockShouldThrowError() {
        supplyMock.setStock(50);
        when(supplyRepository.findById("64fa3b1234567890abcdef34")).thenReturn(Mono.just(supplyMock));

        StepVerifier.create(supplyService.delete("64fa3b1234567890abcdef34"))
                .expectError(BusinessValidationException.class)
                .verify();
    }

    @Test
    @DisplayName("Eliminar insumo con stock 0 debe desactivarlo")
    void deleteWithZeroStockShouldDeactivate() {
        supplyMock.setStock(0);
        when(supplyRepository.findById("64fa3b1234567890abcdef34")).thenReturn(Mono.just(supplyMock));
        when(supplyRepository.save(any(Supply.class))).thenAnswer(invocation -> Mono.just(invocation.getArgument(0)));

        StepVerifier.create(supplyService.delete("64fa3b1234567890abcdef34"))
                .expectNextMatches(supply -> Boolean.FALSE.equals(supply.getStatus()) && supply.getDeletedAt() != null)
                .verifyComplete();
    }

    @Test
    @DisplayName("Restaurar insumo debe activarlo nuevamente")
    void restoreExistingSupplyShouldActivate() {
        supplyMock.setStatus(false);
        when(supplyRepository.findById("64fa3b1234567890abcdef34")).thenReturn(Mono.just(supplyMock));
        when(supplyRepository.save(any(Supply.class))).thenAnswer(invocation -> Mono.just(invocation.getArgument(0)));

        StepVerifier.create(supplyService.restore("64fa3b1234567890abcdef34"))
                .expectNextMatches(supply -> Boolean.TRUE.equals(supply.getStatus()) && supply.getRestoredAt() != null)
                .verifyComplete();
    }
}
