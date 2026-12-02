package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.dto.request.HarvestDetailRequestDto;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Crop;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropRepository;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Set;

/** Closes the cycle of harvested crops: the crop becomes inactive and its plot becomes available. */
@Service
@RequiredArgsConstructor
public class CropHarvestService {

    private static final String CROP_NOT_FOUND_TEMPLATE = "El cultivo con ID %d no existe.";
    private static final String CROP_INACTIVE_TEMPLATE =
            "El cultivo '%s' (ID %d) ya fue cosechado o está eliminado. Seleccione un cultivo activo.";

    private final CropRepository cropRepository;
    private final CropPlotService cropPlotService;

    // Crops already registered in the harvest being edited are closed, so they are not validated again.
    Mono<List<Crop>> requireHarvestable(List<HarvestDetailRequestDto> details, Set<Integer> alreadyHarvested) {
        return Flux.fromIterable(details)
                .map(HarvestDetailRequestDto::getCropId)
                .filter(cropId -> !alreadyHarvested.contains(cropId))
                .distinct()
                .concatMap(this::findActiveCrop)
                .collectList();
    }

    private Mono<Crop> findActiveCrop(Integer cropId) {
        return ReactiveGuards.requireFound(
                        cropRepository.findById(cropId.longValue()), String.format(CROP_NOT_FOUND_TEMPLATE, cropId))
                .flatMap(crop -> Boolean.TRUE.equals(crop.getStatus())
                        ? Mono.just(crop)
                        : Mono.error(new BusinessValidationException(
                                String.format(CROP_INACTIVE_TEMPLATE, crop.getName(), cropId))));
    }

    // SQL Server first: a MongoDB failure rolls back the surrounding harvest transaction.
    Mono<Void> closeCrops(List<Crop> crops) {
        return Flux.fromIterable(crops)
                .concatMap(this::deactivate)
                .collectList()
                .flatMapMany(Flux::fromIterable)
                .concatMap(this::releasePlotIfUnused)
                .then();
    }

    private Mono<Crop> deactivate(Crop crop) {
        crop.setStatus(false);
        crop.setUpdatedAt(Timestamps.now());
        return cropRepository.save(crop);
    }

    private Mono<Crop> releasePlotIfUnused(Crop crop) {
        if (ReactiveGuards.isBlank(crop.getPlotId())) {
            return Mono.just(crop);
        }
        return cropRepository.findByPlotId(crop.getPlotId())
                .any(otherCrop -> Boolean.TRUE.equals(otherCrop.getStatus()))
                .flatMap(stillPlanted -> stillPlanted
                        ? Mono.just(crop)
                        : cropPlotService.releaseAssignedPlot(crop));
    }
}
