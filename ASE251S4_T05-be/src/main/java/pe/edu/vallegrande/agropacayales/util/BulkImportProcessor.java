package pe.edu.vallegrande.agropacayales.util;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.codec.multipart.FilePart;
import pe.edu.vallegrande.agropacayales.dto.response.ImportResultDto;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.exception.ImportRowException;
import pe.edu.vallegrande.agropacayales.exception.ResourceNotFoundException;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper.ImportLayout;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;
import reactor.util.function.Tuple2;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.function.Function;

@Slf4j
public final class BulkImportProcessor {

    private static final String MISSING_COLUMNS_TEMPLATE = "Fila %d: columnas insuficientes (%d/%d).";
    private static final String ROW_MESSAGE_TEMPLATE = "Fila %d: %s";
    // Row 1 is the header, so the first data row is reported as row 2, as users see it in the file.
    private static final int FIRST_DATA_ROW_NUMBER = 2;
    private static final int IMPORTED_ROW = 1;
    private static final int FAILED_ROW = 0;
    private static final int NO_IMPORTED_ROWS = 0;

    private BulkImportProcessor() {
    }

    public static Mono<ImportResultDto> importCsv(
            FilePart filePart, Function<List<String[]>, Mono<ImportResultDto>> rowBatchHandler) {
        return FilePartReader.readBytes(filePart)
                .flatMap(fileBytes -> Mono.fromCallable(() -> CsvRowParser.parseRows(fileBytes))
                        .subscribeOn(Schedulers.boundedElastic()))
                .flatMap(rowBatchHandler);
    }

    public static Mono<ImportResultDto> importExcel(
            FilePart filePart, int expectedColumns, Function<List<String[]>, Mono<ImportResultDto>> rowBatchHandler) {
        return FilePartReader.readBytes(filePart)
                .flatMap(fileBytes -> Mono.fromCallable(() -> ExcelRowParser.parseRows(fileBytes, expectedColumns))
                        .subscribeOn(Schedulers.boundedElastic()))
                .flatMap(rowBatchHandler);
    }

    public static <T> Mono<ImportResultDto> importRows(
            List<String[]> rows, ImportLayout<T> layout, Validator validator, Function<T, Mono<T>> persistFunction) {
        return Mono.defer(() -> importBatch(rows,
                new RowImportContext<>(layout, validator, persistFunction, new ArrayList<>())));
    }

    private static <T> Mono<ImportResultDto> importBatch(List<String[]> rows, RowImportContext<T> context) {
        // concatMap keeps rows in file order so the error list follows the same order.
        return Flux.fromIterable(rows)
                .index()
                .concatMap(indexedRow -> importRow(context, indexedRow))
                .reduce(NO_IMPORTED_ROWS, Integer::sum)
                .map(importedCount -> toImportResult(rows.size(), importedCount, context.errorMessages()));
    }

    private static <T> Mono<Integer> importRow(RowImportContext<T> context, Tuple2<Long, String[]> indexedRow) {
        int rowNumber = Math.toIntExact(indexedRow.getT1()) + FIRST_DATA_ROW_NUMBER;
        return Mono.fromCallable(() -> mapAndValidateRow(context, indexedRow.getT2(), rowNumber))
                .flatMap(context.persistFunction())
                .map(savedEntity -> IMPORTED_ROW)
                .onErrorResume(error -> recordRowFailure(context.errorMessages(), describeRowFailure(rowNumber, error)));
    }

    private static <T> T mapAndValidateRow(RowImportContext<T> context, String[] columns, int rowNumber) {
        int expectedColumns = context.layout().expectedColumns();
        if (columns.length < expectedColumns) {
            throw new BusinessValidationException(
                    String.format(MISSING_COLUMNS_TEMPLATE, rowNumber, columns.length, expectedColumns));
        }
        T entity = context.layout().rowMapper().apply(columns, rowNumber);
        validateBeanConstraints(entity, rowNumber, context.validator());
        return entity;
    }

    private static <T> void validateBeanConstraints(T entity, int rowNumber, Validator validator) {
        if (validator == null || entity == null) {
            return;
        }
        Set<ConstraintViolation<T>> violations = validator.validate(entity);
        if (!violations.isEmpty()) {
            throw new BusinessValidationException(
                    String.format(ROW_MESSAGE_TEMPLATE, rowNumber, violations.iterator().next().getMessage()));
        }
    }

    // Business messages are user friendly; technical details stay in the logs only.
    private static String describeRowFailure(int rowNumber, Throwable error) {
        if (error instanceof BusinessValidationException || error instanceof ResourceNotFoundException) {
            String message = error.getMessage();
            return message.startsWith(String.format(ROW_MESSAGE_TEMPLATE, rowNumber, ""))
                    ? message
                    : String.format(ROW_MESSAGE_TEMPLATE, rowNumber, message);
        }
        ImportRowException importError = ImportRowException.unexpected(rowNumber, error);
        log.warn("Error inesperado al importar la fila {}", rowNumber, importError);
        return importError.getMessage();
    }

    private static Mono<Integer> recordRowFailure(List<String> errorMessages, String failureMessage) {
        errorMessages.add(failureMessage);
        return Mono.just(FAILED_ROW);
    }

    private static ImportResultDto toImportResult(int totalRows, int importedCount, List<String> errorMessages) {
        return new ImportResultDto(totalRows, importedCount, totalRows - importedCount, errorMessages);
    }

    private record RowImportContext<T>(
            ImportLayout<T> layout,
            Validator validator,
            Function<T, Mono<T>> persistFunction,
            List<String> errorMessages) {
    }
}
