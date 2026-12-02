package pe.edu.vallegrande.agropacayales.repository.mongo;

import pe.edu.vallegrande.agropacayales.model.Plot;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface PlotRepository extends ReactiveMongoRepository<Plot, String>, StatusFilteredRepository<Plot> {

    Flux<Plot> findByStatus(Boolean status);

    Mono<Boolean> existsByNameIgnoreCase(String name);

    Mono<Boolean> existsByNameIgnoreCaseAndIdNot(String name, String id);
}
