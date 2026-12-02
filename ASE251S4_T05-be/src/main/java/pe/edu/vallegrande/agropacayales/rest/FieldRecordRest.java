package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.model.FieldRecord;
import pe.edu.vallegrande.agropacayales.service.FieldRecordService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/fichas-campo")
@RequiredArgsConstructor
@Tag(name = "FieldRecord-Rest", description = "Operaciones reactivas para diario técnico y fichas de campo (WebFlux + MongoDB)")
public class FieldRecordRest {

    private final FieldRecordService fieldRecordService;

    @GetMapping
    @Operation(summary = "Listar todas las fichas de campo")
    public Flux<FieldRecord> findAll() {
        return fieldRecordService.findAll();
    }

    @GetMapping("/estado/{estado}")
    @Operation(summary = "Listar fichas de campo por estado")
    public Flux<FieldRecord> findByStatus(@PathVariable("estado") Boolean status) {
        return fieldRecordService.findByStatus(status);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener ficha de campo por ID")
    @ApiResponse(responseCode = "200", description = "Ficha encontrada")
    @ApiResponse(responseCode = "404", description = "Ficha no encontrada")
    public Mono<ResponseEntity<FieldRecord>> findById(@PathVariable String id) {
        return fieldRecordService.findById(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @PostMapping
    @Operation(summary = "Registrar nueva ficha de campo")
    @ApiResponse(responseCode = "201", description = "Ficha creada exitosamente")
    public Mono<ResponseEntity<FieldRecord>> create(@RequestBody FieldRecord fieldRecord) {
        return fieldRecordService.create(fieldRecord)
                .map(createdRecord -> ResponseEntity.status(HttpStatus.CREATED).body(createdRecord));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar ficha de campo")
    @ApiResponse(responseCode = "200", description = "Ficha actualizada exitosamente")
    public Mono<ResponseEntity<FieldRecord>> update(@PathVariable String id, @RequestBody FieldRecord fieldRecord) {
        return fieldRecordService.update(id, fieldRecord)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/eliminar")
    @Operation(summary = "Eliminar ficha de campo lógicamente")
    public Mono<ResponseEntity<FieldRecord>> delete(@PathVariable String id) {
        return fieldRecordService.delete(id)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/restaurar")
    @Operation(summary = "Restaurar ficha de campo lógicamente")
    public Mono<ResponseEntity<FieldRecord>> restore(@PathVariable String id) {
        return fieldRecordService.restore(id)
                .map(ResponseEntity::ok);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Desactivar ficha de campo (DELETE alias)")
    public Mono<ResponseEntity<FieldRecord>> deleteByPath(@PathVariable String id) {
        return fieldRecordService.delete(id)
                .map(ResponseEntity::ok);
    }
}
