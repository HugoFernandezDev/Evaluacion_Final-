package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.model.Plot;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface PlotService extends ImportExportService {
    Flux<Plot> findAll();
    Flux<Plot> findByStatus(Boolean status);
    Mono<Plot> findById(String id);
    Mono<Plot> create(Plot plot);
    Mono<Plot> update(String id, Plot plot);
    Mono<Plot> delete(String id);
    Mono<Plot> restore(String id);
}
