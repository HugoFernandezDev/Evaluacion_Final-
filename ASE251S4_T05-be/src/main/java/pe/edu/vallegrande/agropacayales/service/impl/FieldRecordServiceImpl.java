package pe.edu.vallegrande.agropacayales.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import pe.edu.vallegrande.agropacayales.exception.ResourceNotFoundException;
import pe.edu.vallegrande.agropacayales.mapper.FieldRecordMerger;
import pe.edu.vallegrande.agropacayales.mapper.FieldRecordReferenceEnricher;
import pe.edu.vallegrande.agropacayales.model.FieldRecord;
import pe.edu.vallegrande.agropacayales.repository.mongo.FieldRecordRepository;
import pe.edu.vallegrande.agropacayales.service.FieldRecordService;
import pe.edu.vallegrande.agropacayales.util.LogicalStatusTransitions;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;
import pe.edu.vallegrande.agropacayales.util.Timestamps;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.time.LocalDate;

@Slf4j
@Service
@RequiredArgsConstructor
public class FieldRecordServiceImpl implements FieldRecordService {

    private static final String RECORD_CODE_PREFIX = "FC-";
    // Keeps the printed code short (up to 5 digits); uniqueness comes from the Mongo id.
    private static final long RECORD_CODE_SUFFIX_RANGE = 100_000L;
    private static final String NOT_FOUND_MESSAGE = "Ficha de campo no encontrada con identificador: ";

    private final FieldRecordRepository fieldRecordRepository;
    private final FieldRecordReferenceEnricher referenceEnricher;

    @Override
    public Flux<FieldRecord> findAll() {
        return fieldRecordRepository.findAll();
    }

    @Override
    public Flux<FieldRecord> findByStatus(Boolean status) {
        return fieldRecordRepository.findByStatus(status);
    }

    // Accept the readable record code as well as the Mongo id.
    @Override
    public Mono<FieldRecord> findById(String id) {
        return fieldRecordRepository.findById(id)
                .switchIfEmpty(fieldRecordRepository.findByRecordCode(id).next())
                .switchIfEmpty(Mono.error(() -> new ResourceNotFoundException(NOT_FOUND_MESSAGE + id)));
    }

    @Override
    public Mono<FieldRecord> create(FieldRecord fieldRecord) {
        initializeNewRecord(fieldRecord);
        return saveWithReferences(fieldRecord)
                .doOnSuccess(savedRecord -> log.info("Ficha de campo registrada exitosamente: {}", savedRecord.getId()));
    }

    private Mono<FieldRecord> saveWithReferences(FieldRecord fieldRecord) {
        return referenceEnricher.enrichReferences(fieldRecord)
                .then(fieldRecordRepository.save(fieldRecord));
    }

    private void initializeNewRecord(FieldRecord fieldRecord) {
        fieldRecord.setStatus(true);
        fieldRecord.setCreatedAt(Timestamps.now());
        if (ReactiveGuards.isBlank(fieldRecord.getRegistrationDate())) {
            fieldRecord.setRegistrationDate(LocalDate.now().toString());
        }
        if (ReactiveGuards.isBlank(fieldRecord.getRecordCode())) {
            fieldRecord.setRecordCode(generateRecordCode());
        }
    }

    private static String generateRecordCode() {
        return RECORD_CODE_PREFIX + System.currentTimeMillis() % RECORD_CODE_SUFFIX_RANGE;
    }

    @Override
    public Mono<FieldRecord> update(String id, FieldRecord fieldRecord) {
        return findById(id)
                .flatMap(existingRecord -> {
                    FieldRecordMerger.merge(existingRecord, fieldRecord);
                    return referenceEnricher.enrichCropNameIfMissing(existingRecord)
                            .then(fieldRecordRepository.save(existingRecord));
                })
                .doOnSuccess(updatedRecord -> log.info("Ficha de campo actualizada: {}", id));
    }

    @Override
    public Mono<FieldRecord> delete(String id) {
        return LogicalStatusTransitions.delete(findById(id), fieldRecordRepository::save)
                .doOnSuccess(deletedRecord -> log.info("Ficha de campo desactivada lógicamente: {}", id));
    }

    @Override
    public Mono<FieldRecord> restore(String id) {
        return LogicalStatusTransitions.restore(findById(id), fieldRecordRepository::save)
                .doOnSuccess(restoredRecord -> log.info("Ficha de campo restaurada: {}", id));
    }
}
