package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.model.FieldRecord;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface FieldRecordService {
    Flux<FieldRecord> findAll();
    Flux<FieldRecord> findByStatus(Boolean status);
    Mono<FieldRecord> findById(String id);
    Mono<FieldRecord> create(FieldRecord fieldRecord);
    Mono<FieldRecord> update(String id, FieldRecord fieldRecord);
    Mono<FieldRecord> delete(String id);
    Mono<FieldRecord> restore(String id);
}
