package pe.edu.vallegrande.agropacayales.util;

import java.util.List;
import java.util.function.Function;

public record ReportLayout<T>(String sheetTitle, String templateName, String itemsVariable, List<Column<T>> columns) {

    public String[] headers() {
        return columns.stream().map(Column::header).toArray(String[]::new);
    }

    public Object[] toRow(T item) {
        return columns.stream().map(column -> column.value().apply(item)).toArray();
    }

    public record Column<T>(String header, Function<T, Object> value) {
    }
}
