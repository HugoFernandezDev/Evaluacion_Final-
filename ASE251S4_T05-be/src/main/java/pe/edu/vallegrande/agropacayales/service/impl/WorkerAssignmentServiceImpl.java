package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.reactive.TransactionalOperator;
import pe.edu.vallegrande.agropacayales.dto.request.WorkerAssignmentDetailRequestDto;
import pe.edu.vallegrande.agropacayales.dto.request.WorkerAssignmentRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.WorkerAssignmentResponseDto;
import pe.edu.vallegrande.agropacayales.mapper.WorkerAssignmentResponseAssembler;
import pe.edu.vallegrande.agropacayales.mapper.WorkerAssignmentResponseMapper;
import pe.edu.vallegrande.agropacayales.model.CropActivity;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignment;
import pe.edu.vallegrande.agropacayales.model.WorkerAssignmentDetail;
import pe.edu.vallegrande.agropacayales.repository.mongo.UserRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropActivityRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.WorkerAssignmentDetailRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.WorkerAssignmentRepository;
import pe.edu.vallegrande.agropacayales.service.WorkerAssignmentService;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.ReferenceResolver;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WorkerAssignmentServiceImpl implements WorkerAssignmentService {

    private static final boolean ACTIVE = true;
    private static final boolean INACTIVE = false;
    private static final String USER_NOT_FOUND_TEMPLATE = "El usuario con ID %s no existe en MongoDB.";
    private static final String INACTIVE_USER_TEMPLATE = "El usuario '%s' está inactivo.";
    private static final String NOT_FOUND_MESSAGE = "Asignación no encontrada con ID: ";
    private static final String ACTIVITY_NOT_FOUND_MESSAGE = "Actividad de cultivo no encontrada con ID: ";
    private static final String EMPTY_CREATE_DETAILS_MESSAGE = "Debe asignar al menos un trabajador en el detalle.";
    private static final String EMPTY_UPDATE_DETAILS_MESSAGE = "Debe asignar al menos un trabajador en el detalle para editar.";
    private static final String INACTIVE_ACTIVITY_MESSAGE = "La actividad de cultivo seleccionada está inactiva.";
    private static final String INACTIVE_ASSIGNMENT_MESSAGE = "No se puede editar una asignación que se encuentra inactiva.";

    private final WorkerAssignmentRepository assignmentRepository;
    private final WorkerAssignmentDetailRepository assignmentDetailRepository;
    private final CropActivityRepository activityRepository;
    private final UserRepository userRepository;
    private final TransactionalOperator transactionalOperator;
    private final WorkerAssignmentResponseAssembler responseAssembler;

    @Override
    public Flux<WorkerAssignmentResponseDto> findAll() {
        return assembleResponses(assignmentRepository.findAll());
    }

    @Override
    public Flux<WorkerAssignmentResponseDto> findByStatus(Boolean status) {
        return assembleResponses(findHeadersWithStatus(status));
    }

    @Override
    public Flux<WorkerAssignmentResponseDto> findByActivity(Long activityId) {
        return assembleResponses(assignmentRepository.findByActivityId(activityId));
    }

    // A null status means no status filter.
    private Flux<WorkerAssignment> findHeadersWithStatus(Boolean status) {
        return assignmentRepository.findAll()
                .filter(header -> status == null || status.equals(header.getStatus()));
    }

    // Headers are assembled as one batch so details and worker names are loaded once.
    private Flux<WorkerAssignmentResponseDto> assembleResponses(Flux<WorkerAssignment> headers) {
        return headers.collectList().flatMapMany(responseAssembler::toResponses);
    }

    @Override
    public Mono<WorkerAssignmentResponseDto> findById(Long id) {
        return findExisting(id).flatMap(responseAssembler::toResponse);
    }

    @Override
    public Mono<WorkerAssignmentResponseDto> create(WorkerAssignmentRequestDto request) {
        return ReactiveGuards.requireNotEmpty(request.getDetails(), EMPTY_CREATE_DETAILS_MESSAGE)
                .then(Mono.defer(() -> ReactiveGuards.requireFound(
                        activityRepository.findById(request.getActivityId()),
                        ACTIVITY_NOT_FOUND_MESSAGE + request.getActivityId())))
                .flatMap(activity -> ReactiveGuards.requireActive(
                        activity.getStatus(), INACTIVE_ACTIVITY_MESSAGE,
                        () -> prepareDetails(request.getDetails(), true)
                                .flatMap(details -> saveNewAssignment(activity, request, details))))
                .as(transactionalOperator::transactional);
    }

    // Activity cost must include labor, not only supplies.
    private Mono<WorkerAssignmentResponseDto> saveNewAssignment(
            CropActivity activity, WorkerAssignmentRequestDto request, List<WorkerAssignmentDetail> details) {
        BigDecimal totalLaborCost = calculateTotalLaborCost(details);
        LocalDateTime now = Timestamps.now();
        WorkerAssignment assignmentHeader = WorkerAssignment.builder()
                .activityId(request.getActivityId())
                .assignmentDate(now)
                .workedHours(request.getWorkedHours())
                .totalLaborCost(totalLaborCost)
                .observation(request.getObservation())
                .status(ACTIVE)
                .createdAt(now)
                .build();
        return assignmentRepository.save(assignmentHeader)
                .flatMap(savedHeader -> addToActivityCost(activity, totalLaborCost)
                        .then(saveDetails(savedHeader, details)));
    }

    @Override
    public Mono<WorkerAssignmentResponseDto> update(Long id, WorkerAssignmentRequestDto request) {
        return ReactiveGuards.requireNotEmpty(request.getDetails(), EMPTY_UPDATE_DETAILS_MESSAGE)
                .then(Mono.defer(() -> findExisting(id)))
                .flatMap(existingHeader -> ReactiveGuards.requireActive(
                        existingHeader.getStatus(), INACTIVE_ASSIGNMENT_MESSAGE,
                        () -> prepareDetails(request.getDetails(), false)
                                .flatMap(newDetails -> saveUpdatedAssignment(existingHeader, request, newDetails))))
                .as(transactionalOperator::transactional);
    }

    // Apply only the delta so repeated edits never double count.
    private Mono<WorkerAssignmentResponseDto> saveUpdatedAssignment(
            WorkerAssignment existingHeader, WorkerAssignmentRequestDto request, List<WorkerAssignmentDetail> newDetails) {
        BigDecimal totalLaborCost = calculateTotalLaborCost(newDetails);
        BigDecimal costDifference = totalLaborCost.subtract(ReactiveGuards.zeroIfNull(existingHeader.getTotalLaborCost()));
        existingHeader.setActivityId(request.getActivityId());
        existingHeader.setWorkedHours(request.getWorkedHours());
        existingHeader.setObservation(request.getObservation());
        existingHeader.setTotalLaborCost(totalLaborCost);
        existingHeader.setUpdatedAt(Timestamps.now());
        return assignmentRepository.save(existingHeader)
                .flatMap(updatedHeader -> activityRepository.findById(updatedHeader.getActivityId())
                        .flatMap(activity -> addToActivityCost(activity, costDifference))
                        .then(assignmentDetailRepository.deleteByWorkerAssignmentId(updatedHeader.getWorkerAssignmentId()))
                        .then(saveDetails(updatedHeader, newDetails)));
    }

    private Mono<CropActivity> addToActivityCost(CropActivity activity, BigDecimal amount) {
        activity.setTotalCost(ReactiveGuards.zeroIfNull(activity.getTotalCost()).add(amount));
        activity.setUpdatedAt(Timestamps.now());
        return activityRepository.save(activity);
    }

    private Mono<WorkerAssignmentResponseDto> saveDetails(WorkerAssignment header, List<WorkerAssignmentDetail> details) {
        details.forEach(detail -> detail.setWorkerAssignmentId(header.getWorkerAssignmentId()));
        return assignmentDetailRepository.saveAll(details)
                .then(responseAssembler.toResponse(header));
    }

    @Override
    public Mono<WorkerAssignmentResponseDto> delete(Long id) {
        return changeStatus(id, INACTIVE);
    }

    @Override
    public Mono<WorkerAssignmentResponseDto> restore(Long id) {
        return changeStatus(id, ACTIVE);
    }

    private Mono<WorkerAssignmentResponseDto> changeStatus(Long id, boolean active) {
        return findExisting(id)
                .flatMap(header -> {
                    header.setStatus(active);
                    header.setUpdatedAt(Timestamps.now());
                    return assignmentRepository.save(header);
                })
                .flatMap(responseAssembler::toResponse);
    }

    private Mono<WorkerAssignment> findExisting(Long id) {
        return ReactiveGuards.requireFound(assignmentRepository.findById(id), NOT_FOUND_MESSAGE + id);
    }

    private Mono<List<WorkerAssignmentDetail>> prepareDetails(
            List<WorkerAssignmentDetailRequestDto> detailDtos, boolean validateActive) {
        ReferenceResolver.ActiveCheck<User> activeCheck = new ReferenceResolver.ActiveCheck<>(
                validateActive,
                user -> Boolean.TRUE.equals(user.getStatus()),
                user -> String.format(INACTIVE_USER_TEMPLATE, WorkerAssignmentResponseMapper.fullName(user)));
        return ReferenceResolver.resolveAll(detailDtos, detailDto -> ReferenceResolver
                .requireReference(
                        userRepository.findById(detailDto.getUserId()),
                        String.format(USER_NOT_FOUND_TEMPLATE, detailDto.getUserId()),
                        activeCheck)
                .map(user -> buildDetail(user, detailDto)));
    }

    private WorkerAssignmentDetail buildDetail(User user, WorkerAssignmentDetailRequestDto detailDto) {
        return WorkerAssignmentDetail.builder()
                .userId(user.getId())
                .laborCost(ReactiveGuards.zeroIfNull(detailDto.getLaborCost()))
                .build();
    }

    private BigDecimal calculateTotalLaborCost(List<WorkerAssignmentDetail> details) {
        return details.stream().map(WorkerAssignmentDetail::getLaborCost).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
