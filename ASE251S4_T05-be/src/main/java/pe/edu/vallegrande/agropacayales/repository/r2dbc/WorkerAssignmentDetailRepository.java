package pe.edu.vallegrande.agropacayales.repository.r2dbc;

import pe.edu.vallegrande.agropacayales.model.WorkerAssignmentDetail;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Repository
public interface WorkerAssignmentDetailRepository extends ReactiveCrudRepository<WorkerAssignmentDetail, Long> {
    Flux<WorkerAssignmentDetail> findByWorkerAssignmentId(Long workerAssignmentId);
    Mono<Void> deleteByWorkerAssignmentId(Long workerAssignmentId);
}
