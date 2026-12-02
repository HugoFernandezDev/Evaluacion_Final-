package pe.edu.vallegrande.agropacayales.exception;

import org.springframework.validation.FieldError;
import org.springframework.web.bind.support.WebExchangeBindException;

import java.util.HashMap;
import java.util.Map;

final class FieldErrorCollector {

    private FieldErrorCollector() {
    }

    static Map<String, String> collect(WebExchangeBindException exception) {
        Map<String, String> fieldErrors = new HashMap<>();
        for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
            fieldErrors.put(fieldError.getField(), fieldError.getDefaultMessage());
        }
        return fieldErrors;
    }
}
