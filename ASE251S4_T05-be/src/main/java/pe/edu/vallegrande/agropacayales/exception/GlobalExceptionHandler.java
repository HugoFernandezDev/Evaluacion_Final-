package pe.edu.vallegrande.agropacayales.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.support.WebExchangeBindException;
import org.springframework.web.server.ServerWebInputException;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    private static final String INTERNAL_SERVER_ERROR_TITLE = "Error Interno del Servidor";
    private static final String INTERNAL_SERVER_ERROR_MESSAGE =
            "Ocurrió un error interno inesperado al procesar la solicitud. Por favor, inténtelo nuevamente más tarde.";
    private static final String BUSINESS_RULE_TITLE = "Error de regla de negocio";
    private static final String NOT_FOUND_TITLE = "Recurso no encontrado";
    private static final String DUPLICATE_KEY_TITLE = "Conflicto de unicidad de datos";
    private static final String DUPLICATE_KEY_MESSAGE = "Ya existe un registro con los datos únicos ingresados.";
    private static final String FIELD_VALIDATION_TITLE = "Error de validación de campos";
    private static final String FIELD_VALIDATION_MESSAGE = "Uno o más campos no cumplen las validaciones.";
    private static final String UNREADABLE_BODY_TITLE = "Error de lectura de petición";
    private static final String UNREADABLE_BODY_MESSAGE =
            "El formato del cuerpo de la petición (JSON) es inválido o un tipo de dato no coincide.";
    private static final String TEMPORARY_FAILURE_TITLE = "Servicio temporalmente no disponible";
    private static final String TEMPORARY_FAILURE_MESSAGE =
            "No se pudo acceder a los datos temporalmente. Inténtelo nuevamente más tarde.";

    @ExceptionHandler(BusinessValidationException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleBusinessValidation(BusinessValidationException exception) {
        return ErrorResponseFactory.error(HttpStatus.BAD_REQUEST, BUSINESS_RULE_TITLE, exception.getMessage());
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleResourceNotFound(ResourceNotFoundException exception) {
        return ErrorResponseFactory.error(HttpStatus.NOT_FOUND, NOT_FOUND_TITLE, exception.getMessage());
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleDuplicateKey(DuplicateKeyException exception) {
        log.warn("Conflicto de unicidad de datos detectado en persistencia", exception);
        return ErrorResponseFactory.error(HttpStatus.CONFLICT, DUPLICATE_KEY_TITLE, DUPLICATE_KEY_MESSAGE);
    }

    @ExceptionHandler(WebExchangeBindException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleValidationExceptions(WebExchangeBindException exception) {
        return ErrorResponseFactory.errorWithDetails(HttpStatus.BAD_REQUEST, FIELD_VALIDATION_TITLE,
                FIELD_VALIDATION_MESSAGE, FieldErrorCollector.collect(exception));
    }

    @ExceptionHandler(ServerWebInputException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleServerWebInputException(ServerWebInputException exception) {
        return ErrorResponseFactory.errorWithDetails(HttpStatus.BAD_REQUEST, UNREADABLE_BODY_TITLE,
                UNREADABLE_BODY_MESSAGE, exception.getReason());
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleInvalidCredentials(InvalidCredentialsException exception) {
        return ErrorResponseFactory.statusAndMessage(HttpStatus.UNAUTHORIZED, exception.getMessage());
    }

    @ExceptionHandler(TransientDataAccessException.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleTemporaryDataFailure(TransientDataAccessException exception) {
        log.warn("Fallo transitorio en el acceso a datos", exception);
        return ErrorResponseFactory.error(
                HttpStatus.SERVICE_UNAVAILABLE, TEMPORARY_FAILURE_TITLE, TEMPORARY_FAILURE_MESSAGE);
    }

    // Unexpected failures retain a safe client message and full server-side diagnostics.
    @ExceptionHandler(Exception.class)
    public Mono<ResponseEntity<Map<String, Object>>> handleGeneralException(Exception exception) {
        log.error("Error interno no controlado al procesar la solicitud", exception);
        return ErrorResponseFactory.error(
                HttpStatus.INTERNAL_SERVER_ERROR, INTERNAL_SERVER_ERROR_TITLE, INTERNAL_SERVER_ERROR_MESSAGE);
    }
}
