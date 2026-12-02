package pe.edu.vallegrande.agropacayales.util;

import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.util.ReportLayout.Column;

import java.util.List;
import java.util.function.Function;

public final class ReportLayouts {

    private static final String ACTIVE_LABEL = "ACTIVO";
    private static final String INACTIVE_LABEL = "INACTIVO";
    private static final String YES_LABEL = "SI";
    private static final String NO_LABEL = "NO";
    private static final String EMPTY_CELL = "";
    private static final String STATUS_HEADER = "ESTADO";
    private static final String NAME_HEADER = "NOMBRE";

    public static final ReportLayout<Plot> PLOTS = new ReportLayout<>("Parcelas", "parcelas", "parcelas", List.of(
            text(NAME_HEADER, Plot::getName),
            text("UBICACIÓN", Plot::getLocation),
            new Column<>("ÁREA (HA)", Plot::getAreaHectares),
            text("TIPO SUELO", Plot::getSoilType),
            text("RESPONSABLE", Plot::getResponsible),
            text("ESTADO RIEGO", Plot::getIrrigationStatus),
            text("ÚLTIMA SIEMBRA", Plot::getLastPlantingDate),
            text("PRODUCCIÓN ESTIMADA", Plot::getEstimatedProduction),
            text("CULTIVO ACTUAL", Plot::getCurrentCrop),
            text("OBSERVACIONES", Plot::getObservations),
            new Column<>("EN USO", plot -> yesNo(plot.getInUse())),
            new Column<>(STATUS_HEADER, plot -> statusLabel(plot.getStatus()))));

    public static final ReportLayout<Supply> SUPPLIES = new ReportLayout<>("Insumos", "insumos", "insumos", List.of(
            text(NAME_HEADER, Supply::getName),
            text("DESCRIPCIÓN", Supply::getDescription),
            new Column<>("PRECIO", Supply::getPrice),
            new Column<>("STOCK", Supply::getStock),
            text("UNIDAD", Supply::getMeasurementUnit),
            text("TIPO", Supply::getSupplyType),
            text("PROVEEDOR", Supply::getSupplier),
            text("PRESENTACIÓN", Supply::getPresentation),
            new Column<>(STATUS_HEADER, supply -> statusLabel(supply.getStatus()))));

    public static final ReportLayout<User> USERS = new ReportLayout<>("Usuarios", "usuarios", "usuarios", List.of(
            text(NAME_HEADER, User::getFirstName),
            text("APELLIDO", User::getLastName),
            text("CORREO", User::getEmail),
            text("ROL", User::getRole),
            text("FECHA NACIMIENTO", User::getBirthDate),
            text("FECHA CONTRATACIÓN", User::getHireDate),
            new Column<>(STATUS_HEADER, user -> statusLabel(user.getStatus()))));

    private ReportLayouts() {
    }

    private static <T> Column<T> text(String header, Function<T, ?> getter) {
        return new Column<>(header, item -> {
            Object value = getter.apply(item);
            return value != null ? value.toString() : EMPTY_CELL;
        });
    }

    private static String statusLabel(Boolean status) {
        return Boolean.TRUE.equals(status) ? ACTIVE_LABEL : INACTIVE_LABEL;
    }

    private static String yesNo(Boolean enabled) {
        return Boolean.TRUE.equals(enabled) ? YES_LABEL : NO_LABEL;
    }
}
