package pe.edu.vallegrande.agropacayales.mapper;

import pe.edu.vallegrande.agropacayales.model.FieldRecord;
import pe.edu.vallegrande.agropacayales.util.Timestamps;

public final class FieldRecordMerger {

    private FieldRecordMerger() {
    }

    public static void merge(FieldRecord existingRecord, FieldRecord updatedRecord) {
        copyReferenceFields(existingRecord, updatedRecord);
        copyWeatherAndStatusFields(existingRecord, updatedRecord);
        copyActionAndDiagnosticFields(existingRecord, updatedRecord);
    }

    private static void copyReferenceFields(FieldRecord existingRecord, FieldRecord updatedRecord) {
        if (updatedRecord.getCropId() != null) {
            existingRecord.setCropId(updatedRecord.getCropId());
        }
        if (updatedRecord.getCropName() != null) {
            existingRecord.setCropName(updatedRecord.getCropName());
        }
        if (updatedRecord.getUserId() != null) {
            existingRecord.setUserId(updatedRecord.getUserId());
        }
        if (updatedRecord.getUserName() != null) {
            existingRecord.setUserName(updatedRecord.getUserName());
        }
    }

    private static void copyWeatherAndStatusFields(FieldRecord existingRecord, FieldRecord updatedRecord) {
        if (updatedRecord.getPhenologicalStage() != null) {
            existingRecord.setPhenologicalStage(updatedRecord.getPhenologicalStage());
        }
        if (updatedRecord.getAmbientTemperature() != null) {
            existingRecord.setAmbientTemperature(updatedRecord.getAmbientTemperature());
        }
        if (updatedRecord.getRelativeHumidity() != null) {
            existingRecord.setRelativeHumidity(updatedRecord.getRelativeHumidity());
        }
        if (updatedRecord.getWeatherCondition() != null) {
            existingRecord.setWeatherCondition(updatedRecord.getWeatherCondition());
        }
        if (updatedRecord.getCropCondition() != null) {
            existingRecord.setCropCondition(updatedRecord.getCropCondition());
        }
    }

    private static void copyActionAndDiagnosticFields(FieldRecord existingRecord, FieldRecord updatedRecord) {
        if (updatedRecord.getNeedsIrrigation() != null) {
            existingRecord.setNeedsIrrigation(updatedRecord.getNeedsIrrigation());
        }
        if (updatedRecord.getNeedsFumigation() != null) {
            existingRecord.setNeedsFumigation(updatedRecord.getNeedsFumigation());
        }
        if (updatedRecord.getDiagnosis() != null) {
            existingRecord.setDiagnosis(updatedRecord.getDiagnosis());
        }
        if (updatedRecord.getActionTaken() != null) {
            existingRecord.setActionTaken(updatedRecord.getActionTaken());
        }
        if (updatedRecord.getPendingAction() != null) {
            existingRecord.setPendingAction(updatedRecord.getPendingAction());
        }
        existingRecord.setUpdatedAt(Timestamps.now());
    }
}
