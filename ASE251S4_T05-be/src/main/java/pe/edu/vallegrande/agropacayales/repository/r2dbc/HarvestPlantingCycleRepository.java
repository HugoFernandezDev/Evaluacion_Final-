package pe.edu.vallegrande.agropacayales.repository.r2dbc;

import pe.edu.vallegrande.agropacayales.model.HarvestPlantingCycle;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface HarvestPlantingCycleRepository extends ReactiveCrudRepository<HarvestPlantingCycle, Integer> {
    Flux<HarvestPlantingCycle> findByHarvestId(Integer harvestId);
    Mono<Void> deleteByHarvestId(Integer harvestId);
}
