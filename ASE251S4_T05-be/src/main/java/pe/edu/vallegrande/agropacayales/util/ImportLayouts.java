package pe.edu.vallegrande.agropacayales.util;

import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper.ImportLayout;

public final class ImportLayouts {

    private static final int PLOT_COLUMN_COUNT = 10;
    private static final int PLOT_NAME = 0;
    private static final int PLOT_LOCATION = 1;
    private static final int PLOT_AREA_HECTARES = 2;
    private static final int PLOT_SOIL_TYPE = 3;
    private static final int PLOT_RESPONSIBLE = 4;
    private static final int PLOT_IRRIGATION_STATUS = 5;
    private static final int PLOT_LAST_PLANTING_DATE = 6;
    private static final int PLOT_ESTIMATED_PRODUCTION = 7;
    private static final int PLOT_CURRENT_CROP = 8;
    private static final int PLOT_OBSERVATIONS = 9;
    private static final String AREA_FIELD = "areaHectareas";
    private static final String LAST_PLANTING_DATE_FIELD = "fechaUltimaSiembra";

    private static final int SUPPLY_COLUMN_COUNT = 8;
    private static final int SUPPLY_NAME = 0;
    private static final int SUPPLY_DESCRIPTION = 1;
    private static final int SUPPLY_PRICE = 2;
    private static final int SUPPLY_STOCK = 3;
    private static final int SUPPLY_UNIT = 4;
    private static final int SUPPLY_TYPE = 5;
    private static final int SUPPLY_SUPPLIER = 6;
    private static final int SUPPLY_PRESENTATION = 7;
    private static final String PRICE_FIELD = "precio";
    private static final String STOCK_FIELD = "stock";

    private static final int USER_COLUMN_COUNT = 7;
    private static final int USER_FIRST_NAME = 0;
    private static final int USER_LAST_NAME = 1;
    private static final int USER_EMAIL = 2;
    private static final int USER_PASSWORD = 3;
    private static final int USER_ROLE = 4;
    private static final int USER_BIRTH_DATE = 5;
    private static final int USER_HIRE_DATE = 6;
    private static final String BIRTH_DATE_FIELD = "fechaNacimiento";
    private static final String HIRE_DATE_FIELD = "fechaContratacion";

    public static final ImportLayout<Plot> PLOTS = new ImportLayout<>(PLOT_COLUMN_COUNT, ImportLayouts::toPlot);
    public static final ImportLayout<Supply> SUPPLIES = new ImportLayout<>(SUPPLY_COLUMN_COUNT, ImportLayouts::toSupply);
    public static final ImportLayout<User> USERS = new ImportLayout<>(USER_COLUMN_COUNT, ImportLayouts::toUser);

    private ImportLayouts() {
    }

    // Indexes follow the headers of the sample files in /csv.
    private static Plot toPlot(String[] columns, int rowNumber) {
        return Plot.builder()
                .name(columns[PLOT_NAME])
                .location(columns[PLOT_LOCATION])
                .areaHectares(FieldValueParser.parseDecimal(columns[PLOT_AREA_HECTARES], AREA_FIELD))
                .soilType(columns[PLOT_SOIL_TYPE])
                .responsible(columns[PLOT_RESPONSIBLE])
                .irrigationStatus(columns[PLOT_IRRIGATION_STATUS])
                .lastPlantingDate(FieldValueParser.parseDate(columns[PLOT_LAST_PLANTING_DATE], LAST_PLANTING_DATE_FIELD))
                .estimatedProduction(columns[PLOT_ESTIMATED_PRODUCTION])
                .currentCrop(columns[PLOT_CURRENT_CROP])
                .observations(columns[PLOT_OBSERVATIONS])
                .build();
    }

    private static Supply toSupply(String[] columns, int rowNumber) {
        return Supply.builder()
                .name(columns[SUPPLY_NAME])
                .description(columns[SUPPLY_DESCRIPTION])
                .price(FieldValueParser.parseDecimal(columns[SUPPLY_PRICE], PRICE_FIELD))
                .stock(FieldValueParser.parseInteger(columns[SUPPLY_STOCK], STOCK_FIELD))
                .measurementUnit(columns[SUPPLY_UNIT])
                .supplyType(columns[SUPPLY_TYPE])
                .supplier(columns[SUPPLY_SUPPLIER])
                .presentation(columns[SUPPLY_PRESENTATION])
                .build();
    }

    private static User toUser(String[] columns, int rowNumber) {
        return User.builder()
                .firstName(columns[USER_FIRST_NAME])
                .lastName(columns[USER_LAST_NAME])
                .email(columns[USER_EMAIL])
                .password(columns[USER_PASSWORD])
                .role(columns[USER_ROLE])
                .birthDate(FieldValueParser.parseDate(columns[USER_BIRTH_DATE], BIRTH_DATE_FIELD))
                .hireDate(FieldValueParser.parseDate(columns[USER_HIRE_DATE], HIRE_DATE_FIELD))
                .build();
    }
}
