package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.reactive.TransactionalOperator;
import pe.edu.vallegrande.agropacayales.dto.request.HarvestDetailRequestDto;
import pe.edu.vallegrande.agropacayales.dto.request.HarvestRequestDto;
import pe.edu.vallegrande.agropacayales.dto.response.HarvestResponseDto;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.mapper.HarvestResponseMapper;
import pe.edu.vallegrande.agropacayales.model.Crop;
import pe.edu.vallegrande.agropacayales.model.Harvest;
import pe.edu.vallegrande.agropacayales.model.HarvestPlantingCycle;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.HarvestPlantingCycleRepository;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.HarvestRepository;
import pe.edu.vallegrande.agropacayales.service.HarvestService;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HarvestServiceImpl implements HarvestService {

    private static final String SHRINKAGE_EXCEEDED_TEMPLATE = "El cultivo con ID %s excede el límite crítico de merma tolerada (%s%%). Operación abortada.";
    private static final String MAX_SHRINKAGE_RATIO_VALUE = "0.20";
    private static final String PERCENT_MULTIPLIER_VALUE = "100";
    private static final BigDecimal MAX_SHRINKAGE_RATIO = new BigDecimal(MAX_SHRINKAGE_RATIO_VALUE);
    private static final BigDecimal PERCENT_MULTIPLIER = new BigDecimal(PERCENT_MULTIPLIER_VALUE);
    private static final String MAX_SHRINKAGE_PERCENT_LABEL =
            MAX_SHRINKAGE_RATIO.multiply(PERCENT_MULTIPLIER).stripTrailingZeros().toPlainString();
    // 0.01% precision is enough for the shrinkage limit.
    private static final int SHRINKAGE_RATIO_SCALE = 4;
    private static final BigDecimal NO_KILOS = BigDecimal.ZERO;
    private static final String NOT_FOUND_MESSAGE_TEMPLATE = "La cosecha con ID %d no existe.";
    private static final String EMPTY_DETAILS_MESSAGE = "La cosecha debe incluir al menos un detalle de cultivo.";
    private static final String INACTIVE_MESSAGE = "No se puede editar una cosecha que ha sido dada de baja.";

    private final HarvestRepository harvestRepository;
    private final HarvestPlantingCycleRepository detailRepository;
    private final CropHarvestService cropHarvestService;
    private final TransactionalOperator transactionalOperator;

    @Override
    public Flux<HarvestResponseDto> findAll() {
        Mono<List<Harvest>> harvestsMono = harvestRepository.findByStatus(true).collectList();
        Mono<List<HarvestPlantingCycle>> allDetailsMono = detailRepository.findAll().collectList();
        return Mono.zip(harvestsMono, allDetailsMono)
                .flatMapMany(tuple -> Flux.fromIterable(toResponseDtos(tuple.getT1(), tuple.getT2())));
    }

    // One detail query for all harvests avoids N+1.
    private List<HarvestResponseDto> toResponseDtos(List<Harvest> harvests, List<HarvestPlantingCycle> allDetails) {
        Map<Integer, List<HarvestPlantingCycle>> detailsByHarvestId = allDetails.stream()
                .collect(Collectors.groupingBy(HarvestPlantingCycle::getHarvestId));
        return harvests.stream()
                .map(harvest -> HarvestResponseMapper.toResponseDto(
                        harvest, detailsByHarvestId.getOrDefault(harvest.getHarvestId(), Collections.emptyList())))
                .toList();
    }

    @Override
    public Mono<HarvestResponseDto> findById(Integer id) {
        return findExisting(id).flatMap(this::populateResponseDto);
    }

    @Override
    public Mono<HarvestResponseDto> create(HarvestRequestDto request) {
        return requireHarvestDetails(request.getDetails())
                .then(validateDetailShrinkage(request.getDetails()))
                .then(Mono.defer(() -> cropHarvestService.requireHarvestable(request.getDetails(), Set.of())))
                .flatMap(crops -> persistNewHarvest(request, crops))
                .as(transactionalOperator::transactional);
    }

    private Mono<HarvestResponseDto> persistNewHarvest(HarvestRequestDto request, List<Crop> crops) {
        Harvest harvest = Harvest.builder()
                .responsible(request.getResponsible().trim())
                .harvestDate(request.getHarvestDate())
                .status(true)
                .createdAt(Timestamps.now())
                .build();
        return harvestRepository.save(harvest)
                .flatMap(savedHarvest -> replaceDetails(savedHarvest, request.getDetails()))
                .flatMap(response -> cropHarvestService.closeCrops(crops).thenReturn(response));
    }

    @Override
    public Mono<HarvestResponseDto> update(Integer id, HarvestRequestDto request) {
        return requireHarvestDetails(request.getDetails())
                .then(validateDetailShrinkage(request.getDetails()))
                .then(Mono.defer(() -> findExisting(id)))
                .flatMap(existingHarvest -> ReactiveGuards.requireActive(
                        existingHarvest.getStatus(), INACTIVE_MESSAGE,
                        () -> findHarvestableCrops(existingHarvest, request)
                                .flatMap(newCrops -> applyHarvestUpdates(existingHarvest, request)
                                        .flatMap(response -> cropHarvestService.closeCrops(newCrops)
                                                .thenReturn(response)))))
                .as(transactionalOperator::transactional);
    }

    private Mono<List<Crop>> findHarvestableCrops(Harvest existingHarvest, HarvestRequestDto request) {
        return detailRepository.findByHarvestId(existingHarvest.getHarvestId())
                .map(HarvestPlantingCycle::getCropId)
                .collect(Collectors.toSet())
                .flatMap(previousCropIds ->
                        cropHarvestService.requireHarvestable(request.getDetails(), previousCropIds));
    }

    private Mono<HarvestResponseDto> applyHarvestUpdates(Harvest existingHarvest, HarvestRequestDto request) {
        existingHarvest.setResponsible(request.getResponsible().trim());
        existingHarvest.setHarvestDate(request.getHarvestDate());
        existingHarvest.setUpdatedAt(Timestamps.now());
        return harvestRepository.save(existingHarvest)
                .flatMap(updatedHarvest -> detailRepository.deleteByHarvestId(updatedHarvest.getHarvestId())
                        .then(replaceDetails(updatedHarvest, request.getDetails())));
    }

    private Mono<HarvestResponseDto> replaceDetails(Harvest harvest, List<HarvestDetailRequestDto> detailRequests) {
        return detailRepository
                .saveAll(HarvestResponseMapper.toDetailEntities(harvest.getHarvestId(), detailRequests))
                .collectList()
                .map(savedDetails -> HarvestResponseMapper.toResponseDto(harvest, savedDetails));
    }

    @Override
    public Mono<Void> delete(Integer id) {
        return changeStatus(id, false).then();
    }

    @Override
    public Mono<HarvestResponseDto> restore(Integer id) {
        return changeStatus(id, true).flatMap(this::populateResponseDto);
    }

    private Mono<Harvest> changeStatus(Integer id, boolean active) {
        return findExisting(id)
                .flatMap(harvest -> {
                    harvest.setStatus(active);
                    harvest.setUpdatedAt(Timestamps.now());
                    return harvestRepository.save(harvest);
                });
    }

    private Mono<Harvest> findExisting(Integer id) {
        return ReactiveGuards.requireFound(
                harvestRepository.findById(id), String.format(NOT_FOUND_MESSAGE_TEMPLATE, id));
    }

    private Mono<Void> requireHarvestDetails(List<HarvestDetailRequestDto> details) {
        return ReactiveGuards.requireNotEmpty(details, EMPTY_DETAILS_MESSAGE);
    }

    private Mono<Void> validateDetailShrinkage(List<HarvestDetailRequestDto> details) {
        return ReactiveGuards.validate(() -> details.forEach(this::validateShrinkage));
    }

    // Excessive loss is treated as a likely data-entry error.
    private void validateShrinkage(HarvestDetailRequestDto detailRequest) {
        BigDecimal totalKilos = detailRequest.getOptimalKilos().add(detailRequest.getShrinkageKilos());
        if (totalKilos.compareTo(NO_KILOS) <= 0) {
            return;
        }
        BigDecimal shrinkageRatio = detailRequest.getShrinkageKilos()
                .divide(totalKilos, SHRINKAGE_RATIO_SCALE, RoundingMode.HALF_UP);
        if (shrinkageRatio.compareTo(MAX_SHRINKAGE_RATIO) > 0) {
            throw new BusinessValidationException(String.format(
                    SHRINKAGE_EXCEEDED_TEMPLATE, detailRequest.getCropId(), MAX_SHRINKAGE_PERCENT_LABEL));
        }
    }

    private Mono<HarvestResponseDto> populateResponseDto(Harvest harvest) {
        return detailRepository.findByHarvestId(harvest.getHarvestId())
                .collectList()
                .map(details -> HarvestResponseMapper.toResponseDto(harvest, details));
    }
}
