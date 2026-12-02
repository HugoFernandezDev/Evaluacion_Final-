package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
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

    private final PlotRepository plotRepository;

    private static boolean hasPlot(Crop crop) {
        return !ReactiveGuards.isBlank(crop.getPlotId());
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
