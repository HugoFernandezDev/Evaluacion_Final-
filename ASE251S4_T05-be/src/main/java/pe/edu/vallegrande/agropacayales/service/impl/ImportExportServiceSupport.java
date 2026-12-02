package pe.edu.vallegrande.agropacayales.service.impl;

import org.springframework.http.codec.multipart.FilePart;
import pe.edu.vallegrande.agropacayales.dto.response.ImportResultDto;
import pe.edu.vallegrande.agropacayales.repository.mongo.StatusFilteredRepository;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper;
import pe.edu.vallegrande.agropacayales.util.EntityReportExporter;
import pe.edu.vallegrande.agropacayales.util.ExportStatus;
import reactor.core.publisher.Mono;

public abstract class ImportExportServiceSupport<T> {

    private final StatusFilteredRepository<T> statusRepository;
    private final EntityImportMapper<T> importMapper;
    private final EntityReportExporter<T> reportExporter;

    protected ImportExportServiceSupport(
            StatusFilteredRepository<T> statusRepository,
            EntityImportMapper<T> importMapper,
            EntityReportExporter<T> reportExporter) {
        this.statusRepository = statusRepository;
        this.importMapper = importMapper;
        this.reportExporter = reportExporter;
    }

    public abstract Mono<T> create(T entity);

    public Mono<ImportResultDto> importCsv(FilePart filePart) {
        return importMapper.importCsv(filePart, this::create);
    }

    public Mono<ImportResultDto> importExcel(FilePart filePart) {
        return importMapper.importExcel(filePart, this::create);
    }

    public Mono<byte[]> exportExcel(ExportStatus filter) {
        return reportExporter.exportExcel(statusRepository, filter);
    }

    public Mono<byte[]> exportPdf(ExportStatus filter) {
        return reportExporter.exportPdf(statusRepository, filter);
    }
}
