package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.dto.request.CropActivityRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.CropActivityResponseDto;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface CropActivityService {
    Flux<CropActivityResponseDto> findAll();
    Flux<CropActivityResponseDto> findByStatus(Boolean status);
    Mono<CropActivityResponseDto> findById(Long id);
    Mono<CropActivityResponseDto> create(CropActivityRequestDto request);
    Mono<CropActivityResponseDto> update(Long id, CropActivityRequestDto request);
    Mono<CropActivityResponseDto> delete(Long id);
    Mono<CropActivityResponseDto> restore(Long id);
    Mono<CropActivityResponseDto> complete(Long id);
    Flux<CropActivityResponseDto> findByOperator(String userId);
}
