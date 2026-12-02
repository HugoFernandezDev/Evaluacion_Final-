package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.dto.request.HarvestRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.HarvestResponseDto;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface HarvestService {
    Flux<HarvestResponseDto> findAll();
    Mono<HarvestResponseDto> findById(Integer id);
    Mono<HarvestResponseDto> create(HarvestRequestDto request);
    Mono<HarvestResponseDto> update(Integer id, HarvestRequestDto request);
    Mono<Void> delete(Integer id);
    Mono<HarvestResponseDto> restore(Integer id);
}
