package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.dto.request.CropActivityRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.CropActivityResponseDto;
import pe.edu.vallegrande.agropacayales.service.CropActivityService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping({"/api/actividades-cultivos", "/api/actividades"})
@RequiredArgsConstructor
@Tag(name = "CropActivity-Rest", description = "Módulo transaccional de actividades agrícolas y consumo de insumos (WebFlux + SQL Server R2DBC + MongoDB)")
public class CropActivityRest {

    private final CropActivityService cropActivityService;

    @GetMapping
    @Operation(summary = "Listar todas las actividades de cultivo", description = "Retorna el flujo reactivo de todas las actividades registradas con su cabecera y lista de insumos consumidos.")
    public Flux<CropActivityResponseDto> findAll() {
        return cropActivityService.findAll();
    }

    @GetMapping("/estado/{estado}")
    @Operation(summary = "Listar actividades por estado", description = "Filtra actividades activas o inactivas.")
    public Flux<CropActivityResponseDto> findByStatus(@PathVariable("estado") Boolean status) {
        return cropActivityService.findByStatus(status);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener actividad por ID", description = "Obtiene los detalles completos de la cabecera y detalle de la actividad solicitada.")
    @ApiResponse(responseCode = "200", description = "Actividad encontrada")
    @ApiResponse(responseCode = "404", description = "Actividad no encontrada")
    public Mono<ResponseEntity<CropActivityResponseDto>> findById(@PathVariable Long id) {
        return cropActivityService.findById(id)
                .map(ResponseEntity::ok);
    }

    @PostMapping
    @Operation(summary = "Registrar actividad de cultivo", description = "Registra atómicamente la cabecera de la actividad y sus detalles de insumos en SQL Server.")
    @ApiResponse(responseCode = "201", description = "Actividad registrada con éxito")
    @ApiResponse(responseCode = "400", description = "Datos inválidos o insumos no disponibles")
    public Mono<ResponseEntity<CropActivityResponseDto>> create(@Valid @RequestBody CropActivityRequestDto request) {
        return cropActivityService.create(request)
                .map(createdActivity -> ResponseEntity.status(HttpStatus.CREATED).body(createdActivity));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar actividad de cultivo", description = "Actualiza de manera reactiva la cabecera y reemplaza los detalles de insumos en SQL Server.")
    @ApiResponse(responseCode = "200", description = "Actividad actualizada correctamente")
    @ApiResponse(responseCode = "404", description = "Actividad no encontrada")
    public Mono<ResponseEntity<CropActivityResponseDto>> update(
            @PathVariable Long id,
            @Valid @RequestBody CropActivityRequestDto request) {
        return cropActivityService.update(id, request)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/eliminar")
    @Operation(summary = "Eliminar actividad (Lógico)", description = "Desactiva la actividad cambiando su estado a false.")
    public Mono<ResponseEntity<CropActivityResponseDto>> delete(@PathVariable Long id) {
        return cropActivityService.delete(id)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/restaurar")
    @Operation(summary = "Restaurar actividad", description = "Reactiva una actividad previamente desactivada.")
    public Mono<ResponseEntity<CropActivityResponseDto>> restore(@PathVariable Long id) {
        return cropActivityService.restore(id)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/finalizar")
    @Operation(summary = "Finalizar labor de campo", description = "Marca la actividad como culminada y descuenta automáticamente los insumos utilizados de MongoDB.")
    public Mono<ResponseEntity<CropActivityResponseDto>> complete(@PathVariable Long id) {
        return cropActivityService.complete(id)
                .map(ResponseEntity::ok);
    }

    @GetMapping({"/operario/{userId}", "/usuario/{userId}", "/operator/{userId}"})
    @Operation(summary = "Listar labores asignadas al operario", description = "Obtiene las actividades de campo asignadas al trabajador.")
    public Flux<CropActivityResponseDto> findByOperator(@PathVariable("userId") String userId) {
        return cropActivityService.findByOperator(userId);
    }
}
