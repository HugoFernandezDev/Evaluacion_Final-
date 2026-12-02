package pe.edu.vallegrande.agropacayales.repository.r2dbc;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import pe.edu.vallegrande.agropacayales.model.Crop;
import reactor.core.publisher.Flux;

@Repository
public interface CropRepository extends ReactiveCrudRepository<Crop, Long> {
    Flux<Crop> findByStatus(Boolean status);
    Flux<Crop> findByPlotId(String plotId);
}
