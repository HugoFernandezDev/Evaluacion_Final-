package pe.edu.vallegrande.agropacayales.rest;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import pe.edu.vallegrande.agropacayales.dto.response.ImportResultDto;
import pe.edu.vallegrande.agropacayales.service.ImportExportService;
import pe.edu.vallegrande.agropacayales.util.ExportResponse;
import reactor.core.publisher.Mono;

public abstract class ImportExportRest {

    private final ImportExportService importExportService;
    private final String exportFileName;

    protected ImportExportRest(ImportExportService importExportService, String exportFileName) {
        this.importExportService = importExportService;
        this.exportFileName = exportFileName;
    }

    @PostMapping(value = "/importar/csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Importar desde CSV",
            description = "Usa el orden de columnas indicado en la descripción del recurso.")
    public Mono<ImportResultDto> importCsv(@RequestPart("file") FilePart filePart) {
        return importExportService.importCsv(filePart);
    }

    @PostMapping(value = "/importar/excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Importar desde Excel (.xlsx)",
            description = "Usa la primera hoja y el mismo orden de columnas que el CSV.")
    public Mono<ImportResultDto> importExcel(@RequestPart("file") FilePart filePart) {
        return importExportService.importExcel(filePart);
    }

    @GetMapping("/exportar/excel")
    @Operation(summary = "Exportar a Excel",
            description = "Descarga un archivo .xlsx filtrando por estado: activos, inactivos o todos.")
    @ApiResponse(responseCode = "200", description = "Archivo Excel generado")
    @ApiResponse(responseCode = "400", description = "Estado inválido (use activos, inactivos o todos)")
    public Mono<ResponseEntity<byte[]>> exportExcel(
            @Parameter(
                    name = "estado",
                    description = "Filtro de registros a exportar: activos, inactivos o todos",
                    schema = @Schema(allowableValues = {"todos", "activos", "inactivos"}, defaultValue = "todos")
            )
            @RequestParam(name = "estado", defaultValue = "todos") String status) {
        return ExportResponse.excel(exportFileName, status, importExportService::exportExcel);
    }

    @GetMapping("/exportar/pdf")
    @Operation(summary = "Exportar a PDF",
            description = "Descarga un archivo .pdf filtrando por estado: activos, inactivos o todos.")
    @ApiResponse(responseCode = "200", description = "Archivo PDF generado")
    @ApiResponse(responseCode = "400", description = "Estado inválido (use activos, inactivos o todos)")
    public Mono<ResponseEntity<byte[]>> exportPdf(
            @Parameter(
                    name = "estado",
                    description = "Filtro de registros a exportar: activos, inactivos o todos",
                    schema = @Schema(allowableValues = {"todos", "activos", "inactivos"}, defaultValue = "todos")
            )
            @RequestParam(name = "estado", defaultValue = "todos") String status) {
        return ExportResponse.pdf(exportFileName, status, importExportService::exportPdf);
    }
}
