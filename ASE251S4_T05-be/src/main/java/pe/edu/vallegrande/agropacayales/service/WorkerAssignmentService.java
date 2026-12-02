package pe.edu.vallegrande.agropacayales.service;

import pe.edu.vallegrande.agropacayales.dto.request.WorkerAssignmentRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentResponseDto;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

public interface WorkerAssignmentService {
    Flux<WorkerAssignmentResponseDto> findAll();
    Flux<WorkerAssignmentResponseDto> findByStatus(Boolean status);
    Flux<WorkerAssignmentResponseDto> findByActivity(Long activityId);
    Mono<WorkerAssignmentResponseDto> findById(Long id);
    Mono<WorkerAssignmentResponseDto> create(WorkerAssignmentRequestDto request);
    Mono<WorkerAssignmentResponseDto> update(Long id, WorkerAssignmentRequestDto request);
    Mono<WorkerAssignmentResponseDto> delete(Long id);
    Mono<WorkerAssignmentResponseDto> restore(Long id);
}
