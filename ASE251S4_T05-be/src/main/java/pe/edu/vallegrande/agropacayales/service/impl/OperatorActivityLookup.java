package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignment;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignmentDetail;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.WorkerAssignmentDetailRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.WorkerAssignmentRepository;
import reactor.core.publisher.Mono;

import java.util.List;

@Component
@RequiredArgsConstructor
public class OperatorActivityLookup {

    private final WorkerAssignmentRepository assignmentRepository;
    private final WorkerAssignmentDetailRepository assignmentDetailRepository;

    public Mono<List<Long>> findActivityIds(String userId) {
        return findAssignmentIds(userId).flatMap(this::findActivityIdsOfAssignments);
    }

    private Mono<List<Long>> findAssignmentIds(String userId) {
        return assignmentDetailRepository.findAll()
                .filter(detail -> userId.equalsIgnoreCase(detail.getUserId()))
                .map(WorkerAssignmentDetail::getWorkerAssignmentId)
                .distinct()
                .collectList();
    }

    private Mono<List<Long>> findActivityIdsOfAssignments(List<Long> assignmentIds) {
        if (assignmentIds.isEmpty()) {
            return Mono.just(List.of());
        }
        return assignmentRepository.findAll()
                .filter(assignment -> Boolean.TRUE.equals(assignment.getStatus()))
                .filter(assignment -> assignmentIds.contains(assignment.getWorkerAssignmentId()))
                .map(WorkerAssignment::getActivityId)
                .distinct()
                .collectList();
    }
}
