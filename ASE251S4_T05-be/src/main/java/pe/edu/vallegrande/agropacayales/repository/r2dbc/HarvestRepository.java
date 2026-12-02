package pe.edu.vallegrande.agropacayales.repository.r2dbc;

import pe.edu.vallegrande.agropacayales.model.Harvest;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public interface HarvestRepository extends ReactiveCrudRepository<Harvest, Integer> {
    Flux<Harvest> findByStatus(Boolean status);
}
