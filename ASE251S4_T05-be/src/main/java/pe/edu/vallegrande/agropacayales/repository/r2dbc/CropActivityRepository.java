package pe.edu.vallegrande.agropacayales.repository.r2dbc;

import pe.edu.vallegrande.agropacayales.model.CropActivity;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public interface CropActivityRepository extends ReactiveCrudRepository<CropActivity, Long> {
    Flux<CropActivity> findByStatus(Boolean status);
    Flux<CropActivity> findByCropId(Long cropId);
}
