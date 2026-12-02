package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.model.Crop;
import pe.edu.vallegrande.agropacayales.repository.r2dbc.CropRepository;
import pe.edu.vallegrande.agropacayales.service.CropService;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.function.Consumer;

@Service
@RequiredArgsConstructor
public class CropServiceImpl implements CropService {

    private static final boolean ACTIVE = true;
    private static final boolean INACTIVE = false;

    private final CropRepository cropRepository;
    private final CropPlotService cropPlotService;

    @Override
    public Flux<Crop> findActive() {
        return findByStatus(ACTIVE);
    }

    @Override
    public Flux<Crop> findByStatus(Boolean status) {
        return Mono.zip(findCropsWithStatus(status), cropPlotService.loadPlotsById())
                .flatMapMany(tuple -> cropPlotService.attachPlots(tuple.getT1(), tuple.getT2()));
    }

    private Mono<List<Crop>> findCropsWithStatus(Boolean status) {
        return cropRepository.findAll()
                .filter(crop -> status == null || status.equals(crop.getStatus()))
                .collectList();
    }

    @Override
    public Mono<Crop> findById(Long id) {
        return cropRepository.findById(id).flatMap(cropPlotService::populatePlot);
    }

    @Override
    public Flux<Crop> findByPlot(String plotId) {
        return cropRepository.findAll()
                .filter(crop -> plotId != null && plotId.equalsIgnoreCase(crop.getPlotId()))
                .collectList()
                .flatMapMany(cropList -> Flux.fromIterable(cropList).concatMap(cropPlotService::populatePlot));
    }

    @Override
    public Mono<Crop> create(Crop crop) {
        return cropPlotService.validatePlotAvailable(crop.getPlotId(), null)
                .then(Mono.defer(() -> {
                    prepareNewCrop(crop);
                    return saveAndSynchronizePlot(crop);
                }));
    }

    private static void prepareNewCrop(Crop crop) {
        crop.setCreatedAt(Timestamps.now());
        if (crop.getStatus() == null) {
            crop.setStatus(ACTIVE);
        }
    }

    private Mono<Crop> saveAndSynchronizePlot(Crop crop) {
        return cropRepository.save(crop).flatMap(cropPlotService::synchronizePlot);
    }

    // Partial update: only the fields sent by the client overwrite stored values.
    private static void copyPresentFields(Crop existingCrop, Crop sourceCrop) {
        copyIfPresent(sourceCrop.getName(), existingCrop::setName);
        copyIfPresent(sourceCrop.getCropType(), existingCrop::setCropType);
        copyIfPresent(sourceCrop.getPlotId(), existingCrop::setPlotId);
        copyIfPresent(sourceCrop.getObservations(), existingCrop::setObservations);
        copyIfPresent(sourceCrop.getIrrigationFrequencyDays(), existingCrop::setIrrigationFrequencyDays);
        copyIfPresent(sourceCrop.getIdealTemperature(), existingCrop::setIdealTemperature);
        copyIfPresent(sourceCrop.getPlantingDate(), existingCrop::setPlantingDate);
        copyIfPresent(sourceCrop.getRequiresShade(), existingCrop::setRequiresShade);
        existingCrop.setUpdatedAt(Timestamps.now());
    }

    private static <V> void copyIfPresent(V value, Consumer<V> setter) {
        if (value != null) {
            setter.accept(value);
        }
    }

    @Override
    public Mono<Crop> update(Long id, Crop cropData) {
        return cropRepository.findById(id).flatMap(existingCrop -> applyUpdate(existingCrop, cropData));
    }

    private Mono<Crop> applyUpdate(Crop existingCrop, Crop cropData) {
        String previousPlotId = existingCrop.getPlotId();
        String targetPlotId = cropData.getPlotId() != null ? cropData.getPlotId() : previousPlotId;
        return cropPlotService.validatePlotAvailable(targetPlotId, previousPlotId)
                .then(Mono.defer(() -> {
                    copyPresentFields(existingCrop, cropData);
                    return cropRepository.save(existingCrop)
                            .flatMap(updatedCrop -> reassignPlot(previousPlotId, updatedCrop));
                }));
    }

    private Mono<Crop> reassignPlot(String previousPlotId, Crop updatedCrop) {
        Mono<Void> release = shouldReleasePreviousPlot(previousPlotId, updatedCrop.getPlotId())
                ? cropPlotService.releasePlot(previousPlotId)
                : Mono.empty();
        return release.then(Mono.defer(() -> cropPlotService.synchronizePlot(updatedCrop)));
    }

    private boolean shouldReleasePreviousPlot(String previousPlotId, String newPlotId) {
        return previousPlotId != null && !previousPlotId.equalsIgnoreCase(newPlotId);
    }

    @Override
    public Mono<Crop> delete(Long id) {
        return changeStatus(id, INACTIVE).flatMap(cropPlotService::releaseAssignedPlot);
    }

    @Override
    public Mono<Crop> restore(Long id) {
        return cropRepository.findById(id)
                .flatMap(existingCrop -> cropPlotService.validatePlotAvailable(existingCrop.getPlotId(), null)
                        .then(Mono.defer(() -> {
                            existingCrop.setStatus(ACTIVE);
                            existingCrop.setUpdatedAt(Timestamps.now());
                            return cropRepository.save(existingCrop);
                        })))
                .flatMap(cropPlotService::synchronizePlot);
    }

    private Mono<Crop> changeStatus(Long id, boolean active) {
        return cropRepository.findById(id)
                .flatMap(existingCrop -> {
                    existingCrop.setStatus(active);
                    existingCrop.setUpdatedAt(Timestamps.now());
                    return cropRepository.save(existingCrop);
                });
    }
}
