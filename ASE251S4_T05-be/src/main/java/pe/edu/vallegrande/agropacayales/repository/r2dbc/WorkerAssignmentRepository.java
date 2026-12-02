package pe.edu.vallegrande.agropacayales.repository.r2dbc;

import pe.edu.vallegrande.agropacayales.model.WorkerAssignment;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public interface WorkerAssignmentRepository extends ReactiveCrudRepository<WorkerAssignment, Long> {
    Flux<WorkerAssignment> findByStatus(Boolean status);
    Flux<WorkerAssignment> findByActivityId(Long activityId);
}
