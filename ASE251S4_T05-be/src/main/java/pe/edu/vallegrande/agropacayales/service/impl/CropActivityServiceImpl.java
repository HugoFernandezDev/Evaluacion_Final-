package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.reactive.TransactionalOperator;
import pe.edu.vallegrande.agropacayales.dto.request.ActivityDetailRequestDto;
import pe.edu.vallegrande.agropacayales.dto.request.CropActivityRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.CropActivityResponseDto;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.mapper.CropActivityResponseAssembler;
import pe.edu.vallegrande.agropacayales.model.ActivityDetail;
import pe.edu.vallegrande.agropacayales.model.CropActivity;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.repository.mongo.SupplyRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.ActivityDetailRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropActivityRepository;
import pe.edu.vallegrande.agropacayales.service.CropActivityService;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.ReferenceResolver;
import pe.edu.vallegrande.agropacayales.util.LogicalStatusTransitions;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Predicate;

@Service
@RequiredArgsConstructor
public class CropActivityServiceImpl implements CropActivityService {

    private static final String SUPPLY_NOT_FOUND_TEMPLATE = "El insumo con ID %s no existe en MongoDB.";
    private static final String INACTIVE_SUPPLY_TEMPLATE = "El insumo '%s' se encuentra inactivo.";
    private static final String INSUFFICIENT_STOCK_TEMPLATE =
            "Stock insuficiente para el insumo '%s': disponible %d, solicitado %d.";
    // Some clients send the literal text "null" in the path when no operator is selected.
    private static final String UNSELECTED_OPERATOR_PATH_VALUE = "null";
    private static final String NOT_FOUND_MESSAGE = "Actividad de cultivo no encontrada con ID: ";
    private static final String EMPTY_CREATE_DETAILS_MESSAGE = "Debe ingresar al menos un insumo consumido en el detalle.";
    private static final String EMPTY_UPDATE_DETAILS_MESSAGE = "Debe ingresar al menos un insumo en los detalles para editar.";
    private static final String INACTIVE_ACTIVITY_MESSAGE = "No se puede editar una actividad de cultivo que se encuentra inactiva.";
    private static final Predicate<CropActivity> IS_ACTIVE = activity -> Boolean.TRUE.equals(activity.getStatus());
    private static final Predicate<CropActivity> IS_PENDING =
            IS_ACTIVE.and(activity -> !Boolean.TRUE.equals(activity.getCompleted()));

    private final CropActivityRepository activityRepository;
    private final ActivityDetailRepository detailRepository;
    private final SupplyRepository supplyRepository;
    private final SupplyStockUpdater supplyStockUpdater;
    private final OperatorActivityLookup operatorActivityLookup;
    private final TransactionalOperator transactionalOperator;
    private final CropActivityResponseAssembler responseAssembler;

    @Override
    public Flux<CropActivityResponseDto> findAll() {
        return findActivitiesMatching(activity -> true);
    }

    @Override
    public Flux<CropActivityResponseDto> findByStatus(Boolean status) {
        return findActivitiesMatching(activity -> status == null || status.equals(activity.getStatus()));
    }

    @Override
    public Mono<CropActivityResponseDto> findById(Long id) {
        return findExisting(id).flatMap(responseAssembler::toResponse);
    }

    @Override
    public Mono<CropActivityResponseDto> create(CropActivityRequestDto request) {
        return ReactiveGuards.requireNotEmpty(request.getDetails(), EMPTY_CREATE_DETAILS_MESSAGE)
                .then(Mono.defer(() -> prepareDetails(request.getDetails(), true)))
                .flatMap(preparedDetails -> persistNewActivity(request, preparedDetails))
                .as(transactionalOperator::transactional);
    }

    private Mono<CropActivityResponseDto> persistNewActivity(CropActivityRequestDto request, List<ActivityDetail> details) {
        LocalDateTime now = Timestamps.now();
        CropActivity activityHeader = CropActivity.builder()
                .cropId(request.getCropId())
                .activityType(request.getActivityType().trim())
                .description(request.getDescription())
                .activityDate(now)
                .totalCost(calculateTotalCost(details))
                .status(true)
                .completed(false)
                .createdAt(now)
                .build();
        return activityRepository.save(activityHeader)
                .flatMap(savedActivity -> saveDetails(savedActivity, details));
    }

    @Override
    public Mono<CropActivityResponseDto> update(Long id, CropActivityRequestDto request) {
        return ReactiveGuards.requireNotEmpty(request.getDetails(), EMPTY_UPDATE_DETAILS_MESSAGE)
                .then(Mono.defer(() -> findExisting(id)))
                .flatMap(existingActivity -> ReactiveGuards.requireActive(
                        existingActivity.getStatus(), INACTIVE_ACTIVITY_MESSAGE,
                        () -> prepareDetails(request.getDetails(), false)
                                .flatMap(newDetails -> applyUpdatesAndSave(existingActivity, request, newDetails))))
                .as(transactionalOperator::transactional);
    }

    private Mono<CropActivityResponseDto> applyUpdatesAndSave(
            CropActivity existingActivity, CropActivityRequestDto request, List<ActivityDetail> newDetails) {
        existingActivity.setCropId(request.getCropId());
        existingActivity.setActivityType(request.getActivityType().trim());
        existingActivity.setDescription(request.getDescription());
        existingActivity.setTotalCost(calculateTotalCost(newDetails));
        existingActivity.setUpdatedAt(Timestamps.now());
        return activityRepository.save(existingActivity)
                .flatMap(updatedActivity -> detailRepository.deleteByActivityId(updatedActivity.getActivityId())
                        .then(saveDetails(updatedActivity, newDetails)));
    }

    private Mono<CropActivityResponseDto> saveDetails(CropActivity activity, List<ActivityDetail> details) {
        details.forEach(detail -> detail.setActivityId(activity.getActivityId()));
        return detailRepository.saveAll(details)
                .then(responseAssembler.toResponse(activity));
    }

    @Override
    public Mono<CropActivityResponseDto> delete(Long id) {
        return LogicalStatusTransitions.delete(findExisting(id), activityRepository::save)
                .flatMap(responseAssembler::toResponse);
    }

    @Override
    public Mono<CropActivityResponseDto> restore(Long id) {
        return LogicalStatusTransitions.restore(findExisting(id), activityRepository::save)
                .flatMap(responseAssembler::toResponse);
    }

    // Idempotent: completing twice must not discount stock twice.
    @Override
    public Mono<CropActivityResponseDto> complete(Long id) {
        return findExisting(id)
                .flatMap(activity -> Boolean.TRUE.equals(activity.getCompleted())
                        ? responseAssembler.toResponse(activity)
                        : finalizeActivityAndDeductStock(activity));
    }

    private Mono<CropActivityResponseDto> finalizeActivityAndDeductStock(CropActivity activity) {
        activity.setCompleted(true);
        activity.setUpdatedAt(Timestamps.now());
        return supplyStockUpdater.discountConsumedSupplies(detailRepository.findByActivityId(activity.getActivityId()))
                .then(Mono.defer(() -> saveAndPopulate(activity)));
    }

    @Override
    public Flux<CropActivityResponseDto> findByOperator(String userId) {
        if (isUnspecifiedOperator(userId)) {
            return findActivitiesMatching(IS_PENDING);
        }
        return operatorActivityLookup.findActivityIds(userId).flatMapMany(this::findOperatorActivities);
    }

    // Without a selected operator, all pending work is shown.
    private static boolean isUnspecifiedOperator(String userId) {
        return ReactiveGuards.isBlank(userId) || UNSELECTED_OPERATOR_PATH_VALUE.equalsIgnoreCase(userId);
    }

    // Each operator sees strictly their assigned active activities (most recent first).
    private Flux<CropActivityResponseDto> findOperatorActivities(List<Long> activityIds) {
        if (activityIds.isEmpty()) {
            return Flux.empty();
        }
        return assembleResponses(
                activityRepository.findAll()
                        .filter(IS_ACTIVE.and(activity -> activityIds.contains(activity.getActivityId())))
                        .sort((a, b) -> Long.compare(
                                b.getActivityId() != null ? b.getActivityId() : 0L,
                                a.getActivityId() != null ? a.getActivityId() : 0L)));
    }

    private Mono<List<ActivityDetail>> prepareDetails(List<ActivityDetailRequestDto> detailDtos, boolean validateActive) {
        ReferenceResolver.ActiveCheck<Supply> activeCheck = new ReferenceResolver.ActiveCheck<>(
                validateActive,
                supply -> Boolean.TRUE.equals(supply.getStatus()),
                supply -> String.format(INACTIVE_SUPPLY_TEMPLATE, supply.getName()));
        java.util.Map<String, Integer> requestedTotals = new java.util.HashMap<>();
        for (ActivityDetailRequestDto dto : detailDtos) {
            if (dto.getSupplyId() != null && dto.getQuantity() != null) {
                requestedTotals.merge(dto.getSupplyId(), dto.getQuantity(), Integer::sum);
            }
        }
        return ReferenceResolver.resolveAll(detailDtos, detailDto -> ReferenceResolver
                .requireReference(
                        supplyRepository.findById(detailDto.getSupplyId()),
                        String.format(SUPPLY_NOT_FOUND_TEMPLATE, detailDto.getSupplyId()),
                        activeCheck)
                .flatMap(supply -> {
                    int available = ReactiveGuards.zeroIfNull(supply.getStock());
                    int requested = requestedTotals.getOrDefault(
                            detailDto.getSupplyId(), ReactiveGuards.zeroIfNull(detailDto.getQuantity()));
                    if (requested > available) {
                        return Mono.error(new BusinessValidationException(String.format(
                                INSUFFICIENT_STOCK_TEMPLATE, supply.getName(), available, requested)));
                    }
                    return Mono.just(buildDetail(supply, detailDto));
                }));
    }

    // Price is frozen so later supply price changes keep past costs.
    private ActivityDetail buildDetail(Supply supply, ActivityDetailRequestDto detailDto) {
        BigDecimal unitPrice = ReactiveGuards.zeroIfNull(supply.getPrice());
        return ActivityDetail.builder()
                .supplyId(supply.getId())
                .quantity(detailDto.getQuantity())
                .unitPrice(unitPrice)
                .subtotal(unitPrice.multiply(BigDecimal.valueOf(detailDto.getQuantity())))
                .build();
    }

    private BigDecimal calculateTotalCost(List<ActivityDetail> details) {
        return details.stream().map(ActivityDetail::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Mono<CropActivity> findExisting(Long id) {
        return ReactiveGuards.requireFound(activityRepository.findById(id), NOT_FOUND_MESSAGE + id);
    }

    private Mono<CropActivityResponseDto> saveAndPopulate(CropActivity activity) {
        return activityRepository.save(activity).flatMap(responseAssembler::toResponse);
    }

    private Flux<CropActivityResponseDto> findActivitiesMatching(Predicate<CropActivity> criteria) {
        return assembleResponses(activityRepository.findAll().filter(criteria));
    }

    // Activities are assembled as one batch so details and supplies are loaded once.
    private Flux<CropActivityResponseDto> assembleResponses(Flux<CropActivity> activities) {
        return activities.collectList().flatMapMany(responseAssembler::toResponses);
    }
}
