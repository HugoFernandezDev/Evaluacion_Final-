package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.service.SupplyService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/insumos")
@Tag(name = "Supply-Rest", description = "Operaciones reactivas de gestión de insumos agrícolas (WebFlux + MongoDB). Importación CSV y Excel. Formato posicional (8 columnas): nombre,descripcion,precio,stock,unidadMedida,tipoInsumo,proveedor,presentacion. Las filas con menos de 8 columnas se reportan en errores sin detener las demás.")
public class SupplyRest extends ImportExportRest {

    private static final String EXPORT_FILE_NAME = "insumos";

    private final SupplyService supplyService;

    public SupplyRest(SupplyService supplyService) {
        super(supplyService, EXPORT_FILE_NAME);
        this.supplyService = supplyService;
    }

    @GetMapping
    @Operation(summary = "Listar todos los insumos", description = "Obtiene un flujo reactivo con todos los insumos registrados")
    public Flux<Supply> findAll() {
        return supplyService.findAll();
    }

    @GetMapping("/estado/{estado}")
    @Operation(summary = "Listar insumos por estado", description = "Filtra insumos activos o inactivos retornando un Flux")
    public Flux<Supply> findByStatus(@PathVariable("estado") Boolean status) {
        return supplyService.findByStatus(status);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener insumo por ID", description = "Busca un insumo específico por su identificador único")
    @ApiResponse(responseCode = "200", description = "Insumo encontrado")
    @ApiResponse(responseCode = "404", description = "Insumo no encontrado")
    public Mono<ResponseEntity<Supply>> findById(@PathVariable String id) {
        return supplyService.findById(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @PostMapping
    @Operation(summary = "Registrar nuevo insumo", description = "Crea un insumo validando reglas de negocio e integridad")
    @ApiResponse(responseCode = "201", description = "Insumo creado exitosamente")
    @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos o nombre de insumo duplicado")
    public Mono<ResponseEntity<Supply>> create(@Valid @RequestBody Supply supply) {
        return supplyService.create(supply)
                .map(createdSupply -> ResponseEntity.status(HttpStatus.CREATED).body(createdSupply));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar insumo existente", description = "Modifica los datos de un insumo activo existente")
    @ApiResponse(responseCode = "200", description = "Insumo actualizado exitosamente")
    @ApiResponse(responseCode = "400", description = "Datos inválidos o conflicto de nombre")
    @ApiResponse(responseCode = "404", description = "Insumo no encontrado o inactivo")
    public Mono<ResponseEntity<Supply>> update(@PathVariable String id, @Valid @RequestBody Supply supply) {
        return supplyService.update(id, supply)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/eliminar")
    @Operation(summary = "Eliminar insumo (Lógico)", description = "Desactiva un insumo cambiando su estado a false")
    @ApiResponse(responseCode = "200", description = "Insumo eliminado lógicamente")
    @ApiResponse(responseCode = "404", description = "Insumo no encontrado")
    public Mono<ResponseEntity<Supply>> delete(@PathVariable String id) {
        return supplyService.delete(id)
                .map(ResponseEntity::ok);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar insumo por DELETE", description = "Desactiva un insumo cambiando su estado a false")
    public Mono<ResponseEntity<Supply>> deleteByPath(@PathVariable String id) {
        return supplyService.delete(id)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/restaurar")
    @Operation(summary = "Restaurar insumo (Lógico)", description = "Activa nuevamente un insumo previamente inactivo")
    @ApiResponse(responseCode = "200", description = "Insumo restaurado exitosamente")
    @ApiResponse(responseCode = "404", description = "Insumo no encontrado")
    public Mono<ResponseEntity<Supply>> restore(@PathVariable String id) {
        return supplyService.restore(id)
                .map(ResponseEntity::ok);
    }

    @GetMapping("/buscar")
    @Operation(summary = "Buscar insumos por nombre", description = "Busca insumos cuyo nombre contenga la cadena proporcionada")
    public Flux<Supply> searchByName(@RequestParam("nombre") String name) {
        return supplyService.searchByName(name);
    }

    @GetMapping("/filtrar")
    @Operation(summary = "Filtrar insumos por tipo", description = "Filtra insumos según su categoría o tipo")
    public Flux<Supply> filterByType(@RequestParam("tipo") String supplyType) {
        return supplyService.filterByType(supplyType);
    }
}
