package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.service.PlotService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/parcelas")
@Tag(name = "Plot-Rest", description = "Gestión reactiva de parcelas y terrenos de cultivo (WebFlux + MongoDB). Importación CSV y Excel. Formato posicional (10 columnas): nombre,ubicacion,areaHectareas,tipoSuelo,responsable,estadoRiego,fechaUltimaSiembra,produccionEstimada,cultivoActual,observaciones. Las filas con menos de 10 columnas se reportan en errores sin detener las demás.")
public class PlotRest extends ImportExportRest {

    private static final String EXPORT_FILE_NAME = "parcelas";

    private final PlotService plotService;

    public PlotRest(PlotService plotService) {
        super(plotService, EXPORT_FILE_NAME);
        this.plotService = plotService;
    }

    @GetMapping
    @Operation(summary = "Listar parcelas", description = "Obtiene un flujo reactivo con todas las parcelas")
    public Flux<Plot> findAll() {
        return plotService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Buscar parcela por ID", description = "Obtiene una parcela específica por su ID")
    @ApiResponse(responseCode = "200", description = "Parcela encontrada")
    @ApiResponse(responseCode = "404", description = "Parcela no encontrada")
    public Mono<ResponseEntity<Plot>> findById(@PathVariable String id) {
        return plotService.findById(id)
                .map(ResponseEntity::ok)
                .defaultIfEmpty(ResponseEntity.notFound().build());
    }

    @GetMapping("/estado/{estado}")
    @Operation(summary = "Listar parcelas por estado", description = "Filtra parcelas activas o inactivas retornando un Flux")
    public Flux<Plot> findByStatus(@PathVariable("estado") Boolean status) {
        return plotService.findByStatus(status);
    }

    @PostMapping
    @Operation(summary = "Crear parcela", description = "Registra una nueva parcela en la base de datos reactiva")
    @ApiResponse(responseCode = "201", description = "Parcela creada exitosamente")
    @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos o nombre duplicado")
    public Mono<ResponseEntity<Plot>> create(@Valid @RequestBody Plot plot) {
        return plotService.create(plot)
                .map(createdPlot -> ResponseEntity.status(HttpStatus.CREATED).body(createdPlot));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar parcela", description = "Modifica los datos de una parcela existente")
    @ApiResponse(responseCode = "200", description = "Parcela modificada exitosamente")
    @ApiResponse(responseCode = "400", description = "Datos inválidos o conflicto de nombre")
    @ApiResponse(responseCode = "404", description = "Parcela no encontrada")
    public Mono<ResponseEntity<Plot>> update(@PathVariable String id, @Valid @RequestBody Plot plot) {
        return plotService.update(id, plot)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/eliminar")
    @Operation(summary = "Eliminar parcela (Lógico)", description = "Desactiva la parcela cambiando su estado a false")
    @ApiResponse(responseCode = "200", description = "Parcela desactivada lógicamente")
    @ApiResponse(responseCode = "404", description = "Parcela no encontrada")
    public Mono<ResponseEntity<Plot>> delete(@PathVariable String id) {
        return plotService.delete(id)
                .map(ResponseEntity::ok);
    }

    @PatchMapping("/{id}/restaurar")
    @Operation(summary = "Restaurar parcela (Lógico)", description = "Reactiva la parcela cambiando su estado a true")
    @ApiResponse(responseCode = "200", description = "Parcela reactivada lógicamente")
    @ApiResponse(responseCode = "404", description = "Parcela no encontrada")
    public Mono<ResponseEntity<Plot>> restore(@PathVariable String id) {
        return plotService.restore(id)
                .map(ResponseEntity::ok);
    }
}
