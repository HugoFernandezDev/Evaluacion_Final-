package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.model.Supply;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface SupplyService extends ImportExportService {
    Flux<Supply> findAll();
    Flux<Supply> findByStatus(Boolean status);
    Mono<Supply> findById(String id);
    Mono<Supply> create(Supply supply);
    Mono<Supply> update(String id, Supply supply);
    Mono<Supply> delete(String id);
    Mono<Supply> restore(String id);
    Flux<Supply> searchByName(String name);
    Flux<Supply> filterByType(String supplyType);
}
