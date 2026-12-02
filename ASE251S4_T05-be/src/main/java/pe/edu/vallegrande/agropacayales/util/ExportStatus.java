package pe.edu.vallegrande.agropacayales.util;

import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import reactor.core.publisher.Flux;

import java.util.Locale;
import java.util.function.Function;
import java.util.function.Supplier;

public enum ExportStatus {

    ACTIVE(Boolean.TRUE, "Activos", "activos"),
    INACTIVE(Boolean.FALSE, "Inactivos", "inactivos"),
    ALL(null, "Todos", "todos");

    private static final String INVALID_STATUS_TEMPLATE = "Estado de exportación inválido: '%s'. Use: activos, inactivos o todos.";
    private final Boolean status;
    private final String label;
    private final String suffix;

    ExportStatus(Boolean status, String label, String suffix) {
        this.status = status;
        this.label = label;
        this.suffix = suffix;
    }

    public String label() {
        return label;
    }

    public String suffix() {
        return suffix;
    }

    public static ExportStatus from(String value) {
        if (value != null) {
            String normalized = value.trim().toLowerCase(Locale.ROOT);
            if ("activo".equals(normalized)) {
                return ACTIVE;
            }
            if ("inactivo".equals(normalized)) {
                return INACTIVE;
            }
            for (ExportStatus candidate : values()) {
                if (candidate.suffix.equals(normalized)) {
                    return candidate;
                }
            }
        }
        throw new BusinessValidationException(String.format(INVALID_STATUS_TEMPLATE, value));
    }

    public <T> Flux<T> select(Function<Boolean, Flux<T>> byStatus, Supplier<Flux<T>> all) {
        return status == null ? all.get() : byStatus.apply(status);
    }
}
