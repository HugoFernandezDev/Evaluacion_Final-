package pe.edu.vallegrande.agropacayales.repository.mongo;

import pe.edu.vallegrande.agropacayales.model.FieldRecord;
import org.springframework.data.mongodb.repository.ReactiveMongoRepository;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public interface FieldRecordRepository extends ReactiveMongoRepository<FieldRecord, String> {

    Flux<FieldRecord> findByStatus(Boolean status);

    Flux<FieldRecord> findByCropId(Long cropId);

    Flux<FieldRecord> findByRecordCode(String recordCode);
}
