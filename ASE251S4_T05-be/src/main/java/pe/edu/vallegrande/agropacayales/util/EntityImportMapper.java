package pe.edu.vallegrande.agropacayales.util;

import jakarta.validation.Validator;
import org.springframework.http.codec.multipart.FilePart;
import pe.edu.vallegrande.agropacayales.dto.response.ImportResultDto;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.function.BiFunction;
import java.util.function.Function;

public final class EntityImportMapper<T> {

    private final Validator validator;
    private final ImportLayout<T> layout;

    public EntityImportMapper(Validator validator, ImportLayout<T> layout) {
        this.validator = validator;
        this.layout = layout;
    }

    public Mono<ImportResultDto> importCsv(FilePart filePart, Function<T, Mono<T>> persistFunction) {
        return BulkImportProcessor.importCsv(filePart, rows -> saveImportedRows(rows, persistFunction));
    }

    public Mono<ImportResultDto> importExcel(FilePart filePart, Function<T, Mono<T>> persistFunction) {
        return BulkImportProcessor.importExcel(
                filePart, layout.expectedColumns(), rows -> saveImportedRows(rows, persistFunction));
    }

    private Mono<ImportResultDto> saveImportedRows(List<String[]> rows, Function<T, Mono<T>> persistFunction) {
        return BulkImportProcessor.importRows(
                rows, layout, validator, persistFunction);
    }

    public record ImportLayout<T>(int expectedColumns, BiFunction<String[], Integer, T> rowMapper) {
    }
}
