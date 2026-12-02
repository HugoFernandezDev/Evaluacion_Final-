package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.dto.request.HarvestRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.HarvestResponseDto;
import pe.edu.vallegrande.agropacayales.service.HarvestService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequestMapping("/api/harvest")
@RequiredArgsConstructor
@Tag(name = "Harvest-Controller", description = "Módulo transaccional de cosechas y rendimiento de cultivos (WebFlux + SQL Server R2DBC)")
public class HarvestRest {

    private static final String KEY_MESSAGE = "mensaje";
    private static final String DEACTIVATED_MESSAGE = "Cosecha dada de baja de manera lógica correctamente.";

    private final HarvestService harvestService;

    @GetMapping(value = {"", "/listar"})
    @Operation(summary = "Listar todas las cosechas", description = "Retorna un flujo reactivo con todas las cosechas activas y sus detalles de rendimiento.")
    public Flux<HarvestResponseDto> findAll() {
        return harvestService.findAll();
    }

    @GetMapping(value = {"/{id}", "/buscar/{id}"})
    @Operation(summary = "Obtener cosecha por ID", description = "Busca una cosecha específica por su ID retornando cabecera y lista de detalles.")
    @ApiResponse(responseCode = "200", description = "Cosecha encontrada")
    @ApiResponse(responseCode = "404", description = "Cosecha no encontrada")
    public Mono<ResponseEntity<HarvestResponseDto>> findById(@PathVariable Integer id) {
        return harvestService.findById(id)
                .map(ResponseEntity::ok);
    }

    @PostMapping(value = {"", "/registrar"})
    @Operation(summary = "Registrar cosecha", description = "Registra de forma atómica una nueva cosecha con sus detalles por ciclo de cultivo en SQL Server.")
    @ApiResponse(responseCode = "201", description = "Cosecha registrada con éxito")
    @ApiResponse(responseCode = "400", description = "Datos inválidos o merma superior al límite permitido")
    public Mono<ResponseEntity<HarvestResponseDto>> create(@Valid @RequestBody HarvestRequestDto requestDto) {
        return harvestService.create(requestDto)
                .map(createdHarvest -> ResponseEntity.status(HttpStatus.CREATED).body(createdHarvest));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar cosecha", description = "Actualiza la cabecera y el detalle de rendimiento de una cosecha existente en SQL Server.")
    @ApiResponse(responseCode = "200", description = "Cosecha actualizada con éxito")
    @ApiResponse(responseCode = "404", description = "Cosecha no encontrada")
    public Mono<ResponseEntity<HarvestResponseDto>> update(
            @PathVariable Integer id,
            @Valid @RequestBody HarvestRequestDto requestDto) {
        return harvestService.update(id, requestDto)
                .map(ResponseEntity::ok);
    }

    @PutMapping("/restaurar/{id}")
    @Operation(summary = "Restaurar cosecha", description = "Vuelve a activar una cosecha dada de baja.")
    public Mono<ResponseEntity<HarvestResponseDto>> restore(@PathVariable Integer id) {
        return harvestService.restore(id).map(ResponseEntity::ok);
    }

    @PutMapping("/eliminar/{id}")
    @Operation(summary = "Dar de baja cosecha (Lógico)", description = "Cambia el estado de la cosecha a inactivo.")
    public Mono<ResponseEntity<Map<String, String>>> deactivate(@PathVariable Integer id) {
        return harvestService.delete(id)
                .thenReturn(ResponseEntity.ok(Map.of(KEY_MESSAGE, DEACTIVATED_MESSAGE)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar cosecha por ID", description = "Eliminación lógica estándar de cosecha.")
    public Mono<ResponseEntity<Void>> delete(@PathVariable Integer id) {
        return harvestService.delete(id)
                .thenReturn(ResponseEntity.noContent().build());
    }
}
