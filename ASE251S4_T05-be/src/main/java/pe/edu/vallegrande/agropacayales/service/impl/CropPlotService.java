package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Crop;
import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.repository.mongo.PlotRepository;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class CropPlotService {

    private static final boolean OCCUPIED = true;
    private static final boolean AVAILABLE = false;
    private static final String PLOT_REQUIRED_MESSAGE =
            "Regla de negocio: todo cultivo debe estar asignado obligatoriamente a una parcela activa.";
    private static final String PLOT_NOT_FOUND_TEMPLATE =
            "La parcela con ID '%s' no existe en MongoDB.";
    private static final String PLOT_INACTIVE_TEMPLATE =
            "La parcela '%s' se encuentra inactiva y no puede recibir cultivos.";
    private static final String PLOT_OCCUPIED_TEMPLATE =
            "Regla de negocio: la parcela '%s' ya está en uso por '%s'. Seleccione una parcela disponible.";

    private final PlotRepository plotRepository;

    private static boolean hasPlot(Crop crop) {
        return !ReactiveGuards.isBlank(crop.getPlotId());
    }

    Mono<Void> validatePlotAvailable(String plotId, String allowedCurrentPlotId) {
        if (ReactiveGuards.isBlank(plotId)) {
            return Mono.error(new BusinessValidationException(PLOT_REQUIRED_MESSAGE));
        }
        String normalizedPlotId = plotId.trim();
        return plotRepository.findById(normalizedPlotId)
                .switchIfEmpty(Mono.error(new BusinessValidationException(
                        String.format(PLOT_NOT_FOUND_TEMPLATE, normalizedPlotId))))
                .flatMap(plot -> {
                    if (!Boolean.TRUE.equals(plot.getStatus())) {
                        return Mono.error(new BusinessValidationException(
                                String.format(PLOT_INACTIVE_TEMPLATE, plot.getName())));
                    }
                    boolean keepingSamePlot = allowedCurrentPlotId != null
                            && normalizedPlotId.equalsIgnoreCase(allowedCurrentPlotId.trim());
                    if (Boolean.TRUE.equals(plot.getInUse()) && !keepingSamePlot) {
                        String occupant = !ReactiveGuards.isBlank(plot.getCurrentCrop())
                                ? plot.getCurrentCrop()
                                : "otro cultivo activo";
                        return Mono.error(new BusinessValidationException(
                                String.format(PLOT_OCCUPIED_TEMPLATE, plot.getName(), occupant)));
                    }
                    return Mono.empty();
                });
    }

    Mono<Crop> populatePlot(Crop crop) {
        if (!hasPlot(crop)) {
            return Mono.just(crop);
        }
        return plotRepository.findById(crop.getPlotId())
                .map(plot -> {
                    crop.setPlot(plot);
                    return crop;
                })
                .defaultIfEmpty(crop);
    }

    // One crop per plot: saving a crop marks its plot as in use.
    Mono<Crop> synchronizePlot(Crop savedCrop) {
        if (!hasPlot(savedCrop)) {
            return Mono.just(savedCrop);
        }
        return plotRepository.findById(savedCrop.getPlotId())
                .flatMap(plot -> saveOccupancy(plot, savedCrop.getName(), OCCUPIED))
                .map(updatedPlot -> {
                    savedCrop.setPlot(updatedPlot);
                    return savedCrop;
                })
                .defaultIfEmpty(savedCrop);
    }

    // Plots are loaded once and matched in memory to avoid one query per crop (N+1).
    Mono<Map<String, Plot>> loadPlotsById() {
        return plotRepository.findAll().collectMap(Plot::getId, Function.identity());
    }

    Flux<Crop> attachPlots(List<Crop> cropList, Map<String, Plot> plotMap) {
        cropList.stream().filter(CropPlotService::hasPlot).forEach(crop -> crop.setPlot(plotMap.get(crop.getPlotId())));
        return Flux.fromIterable(cropList);
    }

    Mono<Crop> releaseAssignedPlot(Crop savedCrop) {
        if (!hasPlot(savedCrop)) {
            return Mono.just(savedCrop);
        }
        return releasePlot(savedCrop.getPlotId()).thenReturn(savedCrop);
    }

    Mono<Void> releasePlot(String plotId) {
        return plotRepository.findById(plotId)
                .flatMap(plot -> saveOccupancy(plot, null, AVAILABLE))
                .then();
    }

    private Mono<Plot> saveOccupancy(Plot plot, String cropName, boolean occupied) {
        plot.setCurrentCrop(cropName);
        plot.setInUse(occupied);
        plot.setUpdatedAt(Timestamps.now());
        return plotRepository.save(plot);
    }
}
