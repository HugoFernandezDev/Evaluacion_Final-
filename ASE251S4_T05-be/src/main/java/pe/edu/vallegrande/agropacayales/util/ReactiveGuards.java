package pe.edu.vallegrande.agropacayales.util;

import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.exception.ResourceNotFoundException;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.function.Supplier;

public final class ReactiveGuards {

    private static final int NO_QUANTITY = 0;

    private ReactiveGuards() {
    }

    public static <T> Mono<T> requireFound(Mono<T> source, String notFoundMessage) {
        return source.switchIfEmpty(Mono.error(() -> new ResourceNotFoundException(notFoundMessage)));
    }

    // Keeps validator exceptions inside the reactive pipeline.
    public static Mono<Void> validate(Runnable validation) {
        return Mono.fromRunnable(validation);
    }

    public static <T> Mono<T> rejectIfDuplicate(
            Mono<Boolean> duplicateCheck, String duplicateMessage, Supplier<Mono<T>> onUnique) {
        return duplicateCheck.flatMap(duplicateExists -> Boolean.TRUE.equals(duplicateExists)
                ? Mono.error(new BusinessValidationException(duplicateMessage))
                : onUnique.get());
    }

    public static <T> Mono<T> requireActive(Boolean status, String inactiveMessage, Supplier<Mono<T>> onActive) {
        return Boolean.TRUE.equals(status)
                ? onActive.get()
                : Mono.error(new BusinessValidationException(inactiveMessage));
    }

    public static Mono<Void> requireNotEmpty(Collection<?> items, String emptyMessage) {
        return items == null || items.isEmpty()
                ? Mono.error(new BusinessValidationException(emptyMessage))
                : Mono.empty();
    }

    public static boolean isBlank(String textValue) {
        return textValue == null || textValue.isBlank();
    }

    public static BigDecimal zeroIfNull(BigDecimal amount) {
        return amount != null ? amount : BigDecimal.ZERO;
    }

    public static int zeroIfNull(Integer quantity) {
        return quantity != null ? quantity : NO_QUANTITY;
    }
}
