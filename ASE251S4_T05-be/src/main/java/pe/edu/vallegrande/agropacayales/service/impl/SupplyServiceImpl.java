package pe.edu.vallegrande.agropacayales.service.impl;

import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.repository.mongo.SupplyRepository;
import pe.edu.vallegrande.agropacayales.service.SupplyService;
import pe.edu.vallegrande.agropacayales.util.EntityIdentifierGenerator;
import pe.edu.vallegrande.agropacayales.util.LogicalStatusTransitions;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper;
import pe.edu.vallegrande.agropacayales.util.EntityReportExporter;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.Locale;
import java.util.Map;

@Service
public class SupplyServiceImpl extends ImportExportServiceSupport<Supply> implements SupplyService {

    private static final String DUPLICATE_NAME_TEMPLATE = "Ya existe un insumo activo registrado con el nombre '%s'.";
    private static final String DUPLICATE_OTHER_NAME_TEMPLATE = "Ya existe otro insumo activo registrado con el nombre '%s'.";
    private static final String INACTIVE_EDIT_TEMPLATE = "No se puede editar el insumo '%s' porque se encuentra inactivo/eliminado. Por favor, restaure el insumo primero.";
    private static final String STOCK_DELETE_TEMPLATE = "No se puede eliminar el insumo '%s' porque aún cuenta con %d unidades en stock.";
    private static final Map<String, String> TYPE_CODE_BY_KEYWORD = Map.of(
            "FERTILIZANTE", "FERT", "PESTICIDA", "PEST", "HERBICIDA", "HERB",
            "FUNGICIDA", "FUNG", "SEMILLA", "SEMI");
    private static final int MIN_STOCK_FOR_DELETION = 0;
    private static final String SUPPLY_ID_PREFIX = "INS-";
    private static final String ID_SEGMENT_SEPARATOR = "-";
    private static final String DEFAULT_TYPE_CODE = "BIO";
    private static final String NOT_FOUND_MESSAGE = "Insumo no encontrado con ID: ";

    private final SupplyRepository supplyRepository;

    public SupplyServiceImpl(SupplyRepository supplyRepository,
                             EntityImportMapper<Supply> supplyImportMapper,
                             EntityReportExporter<Supply> supplyReportExporter) {
        super(supplyRepository, supplyImportMapper, supplyReportExporter);
        this.supplyRepository = supplyRepository;
    }

    @Override
    public Flux<Supply> findAll() {
        return supplyRepository.findAll();
    }

    @Override
    public Flux<Supply> findByStatus(Boolean status) {
        return supplyRepository.findByStatus(status);
    }

    @Override
    public Mono<Supply> findById(String id) {
        return supplyRepository.findById(id);
    }

    @Override
    public Mono<Supply> create(Supply supply) {
        return ReactiveGuards.validate(() -> SupplyDataValidator.validate(supply))
                .then(Mono.defer(() -> saveNewSupply(supply)));
    }

    private Mono<Supply> saveNewSupply(Supply supply) {
        String trimmedName = supply.getName().trim();
        supply.setName(trimmedName);
        return ReactiveGuards.rejectIfDuplicate(
                supplyRepository.existsByNameIgnoreCaseAndStatusTrue(trimmedName),
                String.format(DUPLICATE_NAME_TEMPLATE, trimmedName),
                () -> {
                    initializeNewSupply(supply);
                    return supplyRepository.save(supply);
                });
    }

    private void initializeNewSupply(Supply supply) {
        if (ReactiveGuards.isBlank(supply.getId())) {
            supply.setId(SUPPLY_ID_PREFIX + resolveTypeCode(supply.getSupplyType())
                    + ID_SEGMENT_SEPARATOR + EntityIdentifierGenerator.generateRandomCode());
        }
        supply.setStatus(true);
        supply.setCreatedAt(Timestamps.now());
        supply.setUpdatedAt(null);
        supply.setDeletedAt(null);
        supply.setRestoredAt(null);
    }

    @Override
    public Mono<Supply> update(String id, Supply supply) {
        return ReactiveGuards.validate(() -> SupplyDataValidator.validate(supply))
                .then(Mono.defer(() -> findExisting(id)))
                .flatMap(existingSupply -> ReactiveGuards.requireActive(
                        existingSupply.getStatus(),
                        String.format(INACTIVE_EDIT_TEMPLATE, existingSupply.getName()),
                        () -> saveUpdatedSupply(existingSupply, supply, id)));
    }

    private Mono<Supply> saveUpdatedSupply(Supply existingSupply, Supply supplyData, String id) {
        String trimmedName = supplyData.getName().trim();
        return ReactiveGuards.rejectIfDuplicate(
                supplyRepository.existsByNameIgnoreCaseAndStatusTrueAndIdNot(trimmedName, id),
                String.format(DUPLICATE_OTHER_NAME_TEMPLATE, trimmedName),
                () -> {
                    copySupplyData(existingSupply, supplyData, trimmedName);
                    return supplyRepository.save(existingSupply);
                });
    }

    private void copySupplyData(Supply existingSupply, Supply supplyData, String trimmedName) {
        existingSupply.setName(trimmedName);
        existingSupply.setDescription(supplyData.getDescription());
        existingSupply.setPrice(supplyData.getPrice());
        existingSupply.setStock(supplyData.getStock());
        existingSupply.setMeasurementUnit(supplyData.getMeasurementUnit());
        existingSupply.setSupplyType(supplyData.getSupplyType());
        existingSupply.setSupplier(supplyData.getSupplier());
        existingSupply.setPresentation(supplyData.getPresentation());
        existingSupply.setUpdatedAt(Timestamps.now());
    }

    // Blocked while stock remains so inventory stays traceable.
    @Override
    public Mono<Supply> delete(String id) {
        return LogicalStatusTransitions.delete(findExisting(id).flatMap(this::requireNoStock), supplyRepository::save);
    }

    private Mono<Supply> requireNoStock(Supply supply) {
        if (ReactiveGuards.zeroIfNull(supply.getStock()) > MIN_STOCK_FOR_DELETION) {
            return Mono.error(new BusinessValidationException(String.format(
                    STOCK_DELETE_TEMPLATE, supply.getName(), supply.getStock())));
        }
        return Mono.just(supply);
    }

    @Override
    public Mono<Supply> restore(String id) {
        return LogicalStatusTransitions.restore(findExisting(id), supplyRepository::save);
    }

    @Override
    public Flux<Supply> searchByName(String name) {
        return supplyRepository.findByNameContainingIgnoreCase(name);
    }

    @Override
    public Flux<Supply> filterByType(String supplyType) {
        return supplyRepository.findBySupplyTypeIgnoreCase(supplyType);
    }

    // contains() also maps free-text types like "FERTILIZANTE FOLIAR".
    private String resolveTypeCode(String supplyType) {
        if (supplyType == null) {
            return DEFAULT_TYPE_CODE;
        }
        String normalizedType = supplyType.trim().toUpperCase(Locale.ROOT);
        return TYPE_CODE_BY_KEYWORD.entrySet().stream()
                .filter(entry -> normalizedType.contains(entry.getKey()))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse(DEFAULT_TYPE_CODE);
    }

    private Mono<Supply> findExisting(String id) {
        return ReactiveGuards.requireFound(supplyRepository.findById(id), NOT_FOUND_MESSAGE + id);
    }
}
