package pe.edu.vallegrande.agropacayales.util;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import reactor.core.publisher.Mono;

import java.util.function.Function;

public final class ExportResponse {

    private static final ExportFormat XLSX = new ExportFormat(".xlsx",
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
    private static final ExportFormat PDF = new ExportFormat(".pdf", MediaType.APPLICATION_PDF);
    private static final String ATTACHMENT_PREFIX = "attachment; filename=";
    private static final String STATUS_SEPARATOR = "_";

    private ExportResponse() {
    }

    public static Mono<ResponseEntity<byte[]>> excel(String entityName, String status,
                                                     Function<ExportStatus, Mono<byte[]>> generator) {
        return byStatus(entityName, status, XLSX, generator);
    }

    public static Mono<ResponseEntity<byte[]>> pdf(String entityName, String status,
                                                   Function<ExportStatus, Mono<byte[]>> generator) {
        return byStatus(entityName, status, PDF, generator);
    }

    public static Mono<ResponseEntity<byte[]>> excel(String entityName, Mono<byte[]> fileContent) {
        return fileContent.map(fileBytes -> attachment(entityName, XLSX, fileBytes));
    }

    public static Mono<ResponseEntity<byte[]>> pdf(String entityName, Mono<byte[]> fileContent) {
        return fileContent.map(fileBytes -> attachment(entityName, PDF, fileBytes));
    }

    // fromCallable routes an invalid status to the 400 handler.
    private static Mono<ResponseEntity<byte[]>> byStatus(String entityName, String status, ExportFormat format,
                                                         Function<ExportStatus, Mono<byte[]>> generator) {
        return Mono.fromCallable(() -> ExportStatus.from(status))
                .flatMap(exportFilter -> generator.apply(exportFilter)
                        .map(fileBytes -> attachment(
                                entityName + STATUS_SEPARATOR + exportFilter.suffix(), format, fileBytes)));
    }

    private static ResponseEntity<byte[]> attachment(String fileName, ExportFormat format, byte[] fileBytes) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ATTACHMENT_PREFIX + fileName + format.extension())
                .contentType(format.mediaType())
                .body(fileBytes);
    }

    private record ExportFormat(String extension, MediaType mediaType) {
    }
}
