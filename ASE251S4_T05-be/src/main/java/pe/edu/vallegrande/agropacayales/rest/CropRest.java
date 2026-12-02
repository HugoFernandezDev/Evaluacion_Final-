package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.model.Crop;
import pe.edu.vallegrande.agropacayales.service.CropService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/cultivos")
@RequiredArgsConstructor
@Tag(name = "Crop-Rest", description = "Catálogo de cultivos (SQL Server) sincronizado con Parcelas (MongoDB Atlas)")
public class CropRest {

    private final CropService cropService;

    @GetMapping
    @Operation(summary = "Listar cultivos activos sincronizados con parcelas")
    public Flux<Crop> findActive() {
        return cropService.findActive();
    }

    @GetMapping("/estado/{estado}")
    @Operation(summary = "Listar cultivos por estado (activos/inactivos)")
    public Flux<Crop> findByStatus(@PathVariable("estado") Boolean status) {
        return cropService.findByStatus(status);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener cultivo por ID con datos de su parcela")
    public Mono<ResponseEntity<Crop>> findById(@PathVariable Long id) {
        return cropService.findById(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @GetMapping(value = {"/parcela/{plotId}", "/plot/{plotId}"})
    @Operation(summary = "Listar cultivos de una parcela (id de MongoDB)")
    public Flux<Crop> findByPlot(@PathVariable("plotId") String plotId) {
        return cropService.findByPlot(plotId);
    }

    @PostMapping
    @Operation(summary = "Registrar nuevo cultivo y sincronizar con parcela en MongoDB")
    public Mono<ResponseEntity<Crop>> create(@RequestBody Crop crop) {
        return cropService.create(crop)
                .map(createdCrop -> ResponseEntity.status(HttpStatus.CREATED).body(createdCrop));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar cultivo existente y sincronizar con parcela en MongoDB")
    public Mono<ResponseEntity<Crop>> update(@PathVariable Long id, @RequestBody Crop crop) {
        return cropService.update(id, crop)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/eliminar")
    @Operation(summary = "Desactivar cultivo lógicamente y liberar la parcela en MongoDB")
    public Mono<ResponseEntity<Crop>> delete(@PathVariable Long id) {
        return cropService.delete(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/restaurar")
    @Operation(summary = "Restaurar cultivo inactivo y re-asignar la parcela en MongoDB")
    public Mono<ResponseEntity<Crop>> restore(@PathVariable Long id) {
        return cropService.restore(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar cultivo (alias REST)")
    public Mono<ResponseEntity<Crop>> deleteByPath(@PathVariable Long id) {
        return delete(id);
    }
}
