package pe.edu.vallegrande.agropacayales.repository.mongo;

import reactor.core.publisher.Flux;

public interface StatusFilteredRepository<T> {

    Flux<T> findByStatus(Boolean status);

    Flux<T> findAll();
}
