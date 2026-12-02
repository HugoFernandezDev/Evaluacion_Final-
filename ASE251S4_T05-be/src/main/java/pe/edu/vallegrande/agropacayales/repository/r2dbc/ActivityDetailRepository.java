package pe.edu.vallegrande.agropacayales.repository.r2dbc;

import pe.edu.vallegrande.agropacayales.model.ActivityDetail;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface ActivityDetailRepository extends ReactiveCrudRepository<ActivityDetail, Long> {
    Flux<ActivityDetail> findByActivityId(Long activityId);
    Mono<Void> deleteByActivityId(Long activityId);
}
