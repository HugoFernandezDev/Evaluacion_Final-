package pe.edu.vallegrande.agropacayales.util;

import pe.edu.vallegrande.agropacayales.model.LogicalDeletable;
import reactor.core.publisher.Mono;

import java.util.function.Function;

public final class LogicalStatusTransitions {

    private LogicalStatusTransitions() {
    }

    public static <T extends LogicalDeletable> Mono<T> delete(Mono<T> existing, Function<T, Mono<T>> save) {
        return existing.flatMap(entity -> {
            entity.markDeleted(Timestamps.now());
            return save.apply(entity);
        });
    }

    public static <T extends LogicalDeletable> Mono<T> restore(Mono<T> existing, Function<T, Mono<T>> save) {
        return existing.flatMap(entity -> {
            entity.markRestored(Timestamps.now());
            return save.apply(entity);
        });
    }
}
