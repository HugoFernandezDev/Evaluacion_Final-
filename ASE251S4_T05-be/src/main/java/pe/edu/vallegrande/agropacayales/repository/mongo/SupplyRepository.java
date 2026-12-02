package pe.edu.vallegrande.agropacayales.repository.mongo;

import pe.edu.vallegrande.agropacayales.model.Supply;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface SupplyRepository extends ReactiveMongoRepository<Supply, String>, StatusFilteredRepository<Supply> {

    Flux<Supply> findByStatus(Boolean status);

    Mono<Boolean> existsByNameIgnoreCaseAndStatusTrue(String name);

    Mono<Boolean> existsByNameIgnoreCaseAndStatusTrueAndIdNot(String name, String id);

    Flux<Supply> findByNameContainingIgnoreCase(String name);

    Flux<Supply> findBySupplyTypeIgnoreCase(String supplyType);
}
