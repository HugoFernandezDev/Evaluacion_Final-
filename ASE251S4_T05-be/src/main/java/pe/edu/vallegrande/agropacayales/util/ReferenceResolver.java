package pe.edu.vallegrande.agropacayales.util;

import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

public final class ReferenceResolver {

    private ReferenceResolver() {
    }

    public static <D, R> Mono<List<R>> resolveAll(List<D> requests, Function<D, Mono<R>> resolveOne) {
        return Flux.fromIterable(requests).flatMap(resolveOne).collectList();
    }

    public static <E> Mono<E> requireReference(Mono<E> lookup, String notFoundMessage, ActiveCheck<E> activeCheck) {
        return lookup
                .switchIfEmpty(Mono.error(() -> new BusinessValidationException(notFoundMessage)))
                .flatMap(activeCheck::verify);
    }

    // Updates skip the active rule so old transactions can keep deactivated references.
    public record ActiveCheck<E>(boolean enabled, Predicate<E> isActive, Function<E, String> inactiveMessage) {

        public Mono<E> verify(E entity) {
            if (enabled && !isActive.test(entity)) {
                return Mono.error(new BusinessValidationException(inactiveMessage.apply(entity)));
            }
            return Mono.just(entity);
        }
    }
}
