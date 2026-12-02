package pe.edu.vallegrande.agropacayales.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.Map;

final class ErrorResponseFactory {

    private static final String KEY_TIMESTAMP = "timestamp";
    private static final String KEY_STATUS = "status";
    private static final String KEY_ERROR = "error";
    private static final String KEY_MESSAGE = "message";
    private static final String KEY_DETAILS = "details";

    private ErrorResponseFactory() {
    }

    static Mono<ResponseEntity<Map<String, Object>>> error(HttpStatus status, String errorTitle, String message) {
        return respond(status, buildBody(status, errorTitle, message));
    }

    static Mono<ResponseEntity<Map<String, Object>>> errorWithDetails(
            HttpStatus status, String errorTitle, String message, Object details) {
        Map<String, Object> body = buildBody(status, errorTitle, message);
        body.put(KEY_DETAILS, details);
        return respond(status, body);
    }

    // Login failures keep the short shape that the clients already read.
    static Mono<ResponseEntity<Map<String, Object>>> statusAndMessage(HttpStatus status, String message) {
        return respond(status, Map.of(KEY_STATUS, status.value(), KEY_MESSAGE, message));
    }

    private static Map<String, Object> buildBody(HttpStatus status, String errorTitle, String message) {
        Map<String, Object> body = new HashMap<>();
        body.put(KEY_TIMESTAMP, Timestamps.now());
        body.put(KEY_STATUS, status.value());
        body.put(KEY_ERROR, errorTitle);
        body.put(KEY_MESSAGE, message);
        return body;
    }

    private static Mono<ResponseEntity<Map<String, Object>>> respond(HttpStatus status, Map<String, Object> body) {
        return Mono.just(ResponseEntity.status(status).body(body));
    }
}
