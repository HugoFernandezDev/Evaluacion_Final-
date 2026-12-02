package pe.edu.vallegrande.agropacayales.service.impl;

import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.repository.mongo.PlotRepository;
import pe.edu.vallegrande.agropacayales.service.PlotService;
import pe.edu.vallegrande.agropacayales.util.EntityIdentifierGenerator;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper;
import pe.edu.vallegrande.agropacayales.util.EntityReportExporter;
import pe.edu.vallegrande.agropacayales.util.LogicalStatusTransitions;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;

@Service
public class PlotServiceImpl extends ImportExportServiceSupport<Plot> implements PlotService {

    private static final String MIN_AREA_TEMPLATE = "El área de la parcela debe ser al menos %s hectáreas.";
    private static final String DUPLICATE_NAME_TEMPLATE = "Ya existe una parcela con el nombre: %s";
    private static final String DUPLICATE_OTHER_NAME_TEMPLATE = "Ya existe otra parcela con el nombre: %s";
    private static final double MIN_HECTARES = 0.1;
    private static final BigDecimal MIN_AREA_HECTARES = BigDecimal.valueOf(MIN_HECTARES);
    private static final double DEFAULT_PH = 7.0;
    private static final double DEFAULT_ORGANIC_MATTER = 2.5;
    private static final double DEFAULT_FLOW_RATE_LPH = 1.6;
    private static final String DEFAULT_SOIL_TEXTURE = "Franco";
    private static final String DEFAULT_IRRIGATION_TYPE = "Goteo";
    private static final String DEFAULT_VALVE_SECTOR = "V-01";
    private static final String PLOT_ID_PREFIX = "PARC-GEN-";
    private static final String NOT_FOUND_MESSAGE = "Parcela no encontrada con ID: ";
    private static final String NAME_REQUIRED_MESSAGE = "El nombre de la parcela es obligatorio.";

    private final PlotRepository plotRepository;

    public PlotServiceImpl(PlotRepository plotRepository,
                           EntityImportMapper<Plot> plotImportMapper,
                           EntityReportExporter<Plot> plotReportExporter) {
        super(plotRepository, plotImportMapper, plotReportExporter);
        this.plotRepository = plotRepository;
    }

    @Override
    public Flux<Plot> findAll() {
        return plotRepository.findAll();
    }

    @Override
    public Flux<Plot> findByStatus(Boolean status) {
        return plotRepository.findByStatus(status);
    }

    @Override
    public Mono<Plot> findById(String id) {
        return plotRepository.findById(id);
    }

    @Override
    public Mono<Plot> create(Plot plot) {
        return ReactiveGuards.validate(() -> validateNewPlot(plot))
                .then(Mono.defer(() -> saveUniquePlot(plot)));
    }

    private void validateNewPlot(Plot plot) {
        validateName(plot);
        if (plot.getAreaHectares() == null || plot.getAreaHectares().compareTo(MIN_AREA_HECTARES) < 0) {
            throw new BusinessValidationException(
                    String.format(MIN_AREA_TEMPLATE, MIN_AREA_HECTARES));
        }
    }

    private void validateName(Plot plot) {
        if (ReactiveGuards.isBlank(plot.getName())) {
            throw new BusinessValidationException(NAME_REQUIRED_MESSAGE);
        }
    }

    private Mono<Plot> saveUniquePlot(Plot plot) {
        String trimmedName = plot.getName().trim();
        plot.setName(trimmedName);
        return ReactiveGuards.rejectIfDuplicate(
                plotRepository.existsByNameIgnoreCase(trimmedName),
                String.format(DUPLICATE_NAME_TEMPLATE, trimmedName),
                () -> {
                    initializeNewPlot(plot);
                    return plotRepository.save(plot);
                });
    }

    private void initializeNewPlot(Plot plot) {
        if (ReactiveGuards.isBlank(plot.getId())) {
            plot.setId(PLOT_ID_PREFIX + EntityIdentifierGenerator.generateRandomCode());
        }
        completeEmbeddedModel(plot);
        plot.setStatus(true);
        plot.setInUse(Boolean.TRUE.equals(plot.getInUse()));
        plot.setCreatedAt(Timestamps.now());
        plot.setUpdatedAt(null);
        plot.setDeletedAt(null);
        plot.setRestoredAt(null);
    }

    @Override
    public Mono<Plot> update(String id, Plot plotData) {
        return ReactiveGuards.validate(() -> validateName(plotData))
                .then(Mono.defer(() -> findExisting(id)))
                .flatMap(existingPlot -> saveUpdatedPlot(existingPlot, plotData, id));
    }

    private Mono<Plot> saveUpdatedPlot(Plot existingPlot, Plot plotData, String id) {
        String trimmedName = plotData.getName().trim();
        return ReactiveGuards.rejectIfDuplicate(
                plotRepository.existsByNameIgnoreCaseAndIdNot(trimmedName, id),
                String.format(DUPLICATE_OTHER_NAME_TEMPLATE, trimmedName),
                () -> {
                    copyPlotData(existingPlot, plotData, trimmedName);
                    return plotRepository.save(existingPlot);
                });
    }

    private void copyPlotData(Plot existingPlot, Plot plotData, String trimmedName) {
        existingPlot.setName(trimmedName);
        existingPlot.setLocation(plotData.getLocation());
        existingPlot.setAreaHectares(plotData.getAreaHectares());
        existingPlot.setSoilType(plotData.getSoilType());
        existingPlot.setResponsible(plotData.getResponsible());
        existingPlot.setIrrigationStatus(plotData.getIrrigationStatus());
        existingPlot.setLastPlantingDate(plotData.getLastPlantingDate());
        existingPlot.setEstimatedProduction(plotData.getEstimatedProduction());
        existingPlot.setCurrentCrop(plotData.getCurrentCrop());
        existingPlot.setObservations(plotData.getObservations());
        copyOptionalPlotFields(existingPlot, plotData);
    }

    // Only overwrite embedded data that was sent, never wipe it.
    private void copyOptionalPlotFields(Plot existingPlot, Plot plotData) {
        if (plotData.getInUse() != null) {
            existingPlot.setInUse(plotData.getInUse());
        }
        if (plotData.getEdaphicConditions() != null) {
            existingPlot.setEdaphicConditions(plotData.getEdaphicConditions());
        }
        if (plotData.getIrrigationSystem() != null) {
            existingPlot.setIrrigationSystem(plotData.getIrrigationSystem());
        }
        completeEmbeddedModel(existingPlot);
        existingPlot.setUpdatedAt(Timestamps.now());
    }

    @Override
    public Mono<Plot> delete(String id) {
        return LogicalStatusTransitions.delete(findExisting(id), plotRepository::save);
    }

    @Override
    public Mono<Plot> restore(String id) {
        return LogicalStatusTransitions.restore(findExisting(id), plotRepository::save);
    }

    // The plots $jsonSchema requires hectares, so derive it here.
    private void completeEmbeddedModel(Plot plot) {
        double rawArea = plot.getAreaHectares() != null ? plot.getAreaHectares().doubleValue() : MIN_HECTARES;
        plot.setHectares(Math.max(rawArea, MIN_HECTARES));
        plot.setEdaphicConditions(buildDefaultEdaphicConditions(plot));
        plot.setIrrigationSystem(buildDefaultIrrigationSystem(plot));
    }

    private Plot.EdaphicConditions buildDefaultEdaphicConditions(Plot plot) {
        Plot.EdaphicConditions edaphic = plot.getEdaphicConditions() != null
                ? plot.getEdaphicConditions() : new Plot.EdaphicConditions();
        if (ReactiveGuards.isBlank(edaphic.getTexture())) {
            edaphic.setTexture(plot.getSoilType() != null ? plot.getSoilType() : DEFAULT_SOIL_TEXTURE);
        }
        if (edaphic.getAveragePh() == null) {
            edaphic.setAveragePh(DEFAULT_PH);
        }
        if (edaphic.getOrganicMatterPercentage() == null) {
            edaphic.setOrganicMatterPercentage(DEFAULT_ORGANIC_MATTER);
        }
        return edaphic;
    }

    private Plot.IrrigationSystem buildDefaultIrrigationSystem(Plot plot) {
        Plot.IrrigationSystem irrigation = plot.getIrrigationSystem() != null
                ? plot.getIrrigationSystem() : new Plot.IrrigationSystem();
        if (ReactiveGuards.isBlank(irrigation.getIrrigationType())) {
            irrigation.setIrrigationType(DEFAULT_IRRIGATION_TYPE);
        }
        if (irrigation.getFlowRateLph() == null) {
            irrigation.setFlowRateLph(DEFAULT_FLOW_RATE_LPH);
        }
        if (ReactiveGuards.isBlank(irrigation.getValveSector())) {
            irrigation.setValveSector(DEFAULT_VALVE_SECTOR);
        }
        return irrigation;
    }

    private Mono<Plot> findExisting(String id) {
        return ReactiveGuards.requireFound(plotRepository.findById(id), NOT_FOUND_MESSAGE + id);
    }
}
