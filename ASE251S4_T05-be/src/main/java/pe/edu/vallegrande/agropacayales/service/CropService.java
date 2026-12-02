package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.model.Crop;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface CropService {
    Flux<Crop> findActive();
    Flux<Crop> findByStatus(Boolean status);
    Mono<Crop> findById(Long id);
    Flux<Crop> findByPlot(String plotId);
    Mono<Crop> create(Crop crop);
    Mono<Crop> update(Long id, Crop crop);
    Mono<Crop> delete(Long id);
    Mono<Crop> restore(Long id);
}
