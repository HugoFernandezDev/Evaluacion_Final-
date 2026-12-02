package pe.edu.vallegrande.agropacayales.service;

import org.springframework.http.codec.multipart.FilePart;
import pe.edu.vallegrande.agropacayales.dto.response.ImportResultDto;
import pe.edu.vallegrande.agropacayales.util.ExportStatus;
import reactor.core.publisher.Mono;

public interface ImportExportService {
    Mono<ImportResultDto> importCsv(FilePart filePart);
    Mono<ImportResultDto> importExcel(FilePart filePart);
    Mono<byte[]> exportExcel(ExportStatus filter);

    default Mono<byte[]> exportExcel() {
        return exportExcel(ExportStatus.ALL);
    }

    Mono<byte[]> exportPdf(ExportStatus filter);

    default Mono<byte[]> exportPdf() {
        return exportPdf(ExportStatus.ALL);
    }
}
