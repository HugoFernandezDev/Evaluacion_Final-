package pe.edu.vallegrande.agropacayales.util;

import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.function.Function;

public final class FieldValueParser {

    private static final String INVALID_DECIMAL_TEMPLATE = "El campo '%s' debe ser un valor decimal válido.";
    private static final String INVALID_INTEGER_TEMPLATE = "El campo '%s' debe ser un número entero válido.";
    private static final String INVALID_DATE_TEMPLATE = "El campo '%s' debe tener formato de fecha YYYY-MM-DD.";

    private FieldValueParser() {
    }

    public static BigDecimal parseDecimal(String rawValue, String fieldName) {
        return parseOrNull(rawValue, fieldName, INVALID_DECIMAL_TEMPLATE, BigDecimal::new);
    }

    public static Integer parseInteger(String rawValue, String fieldName) {
        return parseOrNull(rawValue, fieldName, INVALID_INTEGER_TEMPLATE, Integer::parseInt);
    }

    public static LocalDate parseDate(String rawValue, String fieldName) {
        return parseOrNull(rawValue, fieldName, INVALID_DATE_TEMPLATE, LocalDate::parse);
    }

    // Blank cells map to null; any malformed value is reported with the field name.
    private static <T> T parseOrNull(
            String rawValue, String fieldName, String invalidTemplate, Function<String, T> converter) {
        if (rawValue == null || rawValue.isBlank()) {
            return null;
        }
        try {
            return converter.apply(rawValue.trim());
        } catch (NumberFormatException | DateTimeParseException exception) {
            throw new BusinessValidationException(String.format(invalidTemplate, fieldName), exception);
        }
    }
}
