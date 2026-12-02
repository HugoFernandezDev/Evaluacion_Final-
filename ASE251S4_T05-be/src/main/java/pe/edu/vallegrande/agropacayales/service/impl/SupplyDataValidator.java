package pe.edu.vallegrande.agropacayales.service.impl;

import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.util.ReactiveGuards;

import java.util.List;
import java.util.Locale;

final class SupplyDataValidator {

    private static final String INVALID_UNIT_TEMPLATE = "La unidad de medida '%s' no es válida. Unidades aceptadas: %s";
    private static final String INVALID_TYPE_TEMPLATE = "El tipo de insumo '%s' no es válido. Tipos aceptados: %s";
    private static final String STOCK_LIMIT_TEMPLATE = "El stock ingresado (%d) supera el límite máximo permitido en almacén (%,d unidades).";
    private static final String PRICE_LIMIT_TEMPLATE = "El precio ingresado ($%s) supera el precio unitario máximo razonable ($%,.2f).";
    private static final List<String> ALLOWED_TYPES = List.of(
            "FERTILIZANTE", "PESTICIDA", "HERBICIDA", "FUNGICIDA", "SEMILLA", "OTRO");
    private static final List<String> ALLOWED_UNITS = List.of(
            "kg", "g", "L", "ml", "unidad", "bolsa", "saco", "bidon", "tonelada");
    private static final int MAX_WAREHOUSE_STOCK = 1_000_000;
    private static final double MAX_UNIT_PRICE = 50_000.0;
    private static final String LIST_SEPARATOR = ", ";
    private static final String NAME_REQUIRED_MESSAGE = "El nombre del insumo es obligatorio.";
    private static final String UNIT_REQUIRED_MESSAGE = "La unidad de medida es obligatoria.";
    private static final String TYPE_REQUIRED_MESSAGE = "El tipo de insumo es obligatorio.";

    private SupplyDataValidator() {
    }

    static void validate(Supply supply) {
        if (ReactiveGuards.isBlank(supply.getName())) {
            throw new BusinessValidationException(NAME_REQUIRED_MESSAGE);
        }
        validateMeasurementUnit(supply);
        validateSupplyType(supply);
        validateStockAndPrice(supply);
    }

    private static void validateMeasurementUnit(Supply supply) {
        if (ReactiveGuards.isBlank(supply.getMeasurementUnit())) {
            throw new BusinessValidationException(UNIT_REQUIRED_MESSAGE);
        }
        String trimmedUnit = supply.getMeasurementUnit().trim();
        String normalizedUnit = ALLOWED_UNITS.stream()
                .filter(allowedUnit -> allowedUnit.equalsIgnoreCase(trimmedUnit))
                .findFirst()
                .orElseThrow(() -> new BusinessValidationException(String.format(
                        INVALID_UNIT_TEMPLATE, trimmedUnit, String.join(LIST_SEPARATOR, ALLOWED_UNITS))));
        supply.setMeasurementUnit(normalizedUnit);
    }

    private static void validateSupplyType(Supply supply) {
        if (ReactiveGuards.isBlank(supply.getSupplyType())) {
            throw new BusinessValidationException(TYPE_REQUIRED_MESSAGE);
        }
        String normalizedType = supply.getSupplyType().trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_TYPES.contains(normalizedType)) {
            throw new BusinessValidationException(String.format(
                    INVALID_TYPE_TEMPLATE, supply.getSupplyType(), String.join(LIST_SEPARATOR, ALLOWED_TYPES)));
        }
        supply.setSupplyType(normalizedType);
    }

    private static void validateStockAndPrice(Supply supply) {
        if (supply.getStock() != null && supply.getStock() > MAX_WAREHOUSE_STOCK) {
            throw new BusinessValidationException(String.format(
                    Locale.US, STOCK_LIMIT_TEMPLATE, supply.getStock(), MAX_WAREHOUSE_STOCK));
        }
        if (supply.getPrice() != null && supply.getPrice().doubleValue() > MAX_UNIT_PRICE) {
            throw new BusinessValidationException(String.format(
                    Locale.US, PRICE_LIMIT_TEMPLATE, supply.getPrice(), MAX_UNIT_PRICE));
        }
    }
}
