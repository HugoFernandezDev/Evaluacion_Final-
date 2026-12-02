package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.dto.request.WorkerAssignmentRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentResponseDto;
import pe.edu.vallegrande.agropacayales.service.WorkerAssignmentService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping({"/api/asignaciones-trabajadores", "/api/asignaciones"})
@RequiredArgsConstructor
@Tag(name = "WorkerAssignment-Rest", description = "Módulo transaccional de asignación de operarios y costo de mano de obra (WebFlux + SQL Server R2DBC + MongoDB)")
public class WorkerAssignmentRest {

    private final WorkerAssignmentService assignmentService;

    @GetMapping
    @Operation(summary = "Listar todas las asignaciones", description = "Retorna el flujo de asignaciones con datos de cabecera y detalles de trabajadores asignados.")
    public Flux<WorkerAssignmentResponseDto> findAll() {
        return assignmentService.findAll();
    }

    @GetMapping("/estado/{estado}")
    @Operation(summary = "Listar asignaciones por estado", description = "Filtra asignaciones activas o inactivas.")
    public Flux<WorkerAssignmentResponseDto> findByStatus(@PathVariable("estado") Boolean status) {
        return assignmentService.findByStatus(status);
    }

    @GetMapping("/actividad/{idActividad}")
    @Operation(summary = "Listar asignaciones por ID de actividad", description = "Filtra asignaciones correspondientes a una labor agrícola específica.")
    public Flux<WorkerAssignmentResponseDto> findByActivity(@PathVariable("idActividad") Long activityId) {
        return assignmentService.findByActivity(activityId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar asignación por ID", description = "Obtiene la cabecera y detalle de una asignación específica.")
    @ApiResponse(responseCode = "200", description = "Asignación encontrada")
    @ApiResponse(responseCode = "404", description = "Asignación no encontrada")
    public Mono<ResponseEntity<WorkerAssignmentResponseDto>> findById(@PathVariable Long id) {
        return assignmentService.findById(id)
                .map(ResponseEntity::ok);
    }

    @PostMapping
    @Operation(summary = "Registrar asignación de trabajadores", description = "Registra atómicamente la asignación y sus detalles calculando costos de mano de obra en SQL Server.")
    @ApiResponse(responseCode = "201", description = "Asignación registrada exitosamente")
    @ApiResponse(responseCode = "400", description = "Datos inválidos o usuarios inactivos")
    public Mono<ResponseEntity<WorkerAssignmentResponseDto>> create(@Valid @RequestBody WorkerAssignmentRequestDto request) {
        return assignmentService.create(request)
                .map(createdAssignment -> ResponseEntity.status(HttpStatus.CREATED).body(createdAssignment));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar asignación de trabajadores", description = "Modifica la cabecera y reemplaza los detalles de operarios asignados en SQL Server.")
    @ApiResponse(responseCode = "200", description = "Asignación actualizada exitosamente")
    @ApiResponse(responseCode = "404", description = "Asignación no encontrada")
    public Mono<ResponseEntity<WorkerAssignmentResponseDto>> update(
            @PathVariable Long id,
            @Valid @RequestBody WorkerAssignmentRequestDto request) {
        return assignmentService.update(id, request)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/eliminar")
    @Operation(summary = "Eliminar (Lógico) asignación", description = "Desactiva la asignación.")
    public Mono<ResponseEntity<WorkerAssignmentResponseDto>> delete(@PathVariable Long id) {
        return assignmentService.delete(id)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/restaurar")
    @Operation(summary = "Restaurar asignación", description = "Reactiva una asignación previamente desactivada.")
    public Mono<ResponseEntity<WorkerAssignmentResponseDto>> restore(@PathVariable Long id) {
        return assignmentService.restore(id)
                .map(ResponseEntity::ok);
    }
}
