package pe.edu.vallegrande.agropacayales.util;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class CsvRowParser {

    private static final String UTF8_BOM = "\uFEFF";
    private static final String EMPTY_VALUE = "";
    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int PRESERVE_EMPTY_TRAILING_COLUMNS = -1;
    private static final String LINE_BREAK_REGEX = "\\r?\\n";
    private static final String CSV_DELIMITER_REGEX = "[,;](?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)";
    private static final String SURROUNDING_QUOTES_REGEX = "^\"|\"$";

    private CsvRowParser() {
    }

    public static List<String[]> parseRows(byte[] fileBytes) {
        String[] lines = readLines(fileBytes);
        List<String[]> parsedRows = new ArrayList<>();
        for (int rowIndex = FIRST_DATA_ROW_INDEX; rowIndex < lines.length; rowIndex++) {
            if (lines[rowIndex].isBlank()) {
                continue;
            }
            parsedRows.add(splitColumns(lines[rowIndex]));
        }
        return parsedRows;
    }

    private static String[] readLines(byte[] fileBytes) {
        String rawText = new String(fileBytes, StandardCharsets.UTF_8);
        if (rawText.startsWith(UTF8_BOM)) {
            rawText = rawText.substring(UTF8_BOM.length());
        }
        return rawText.split(LINE_BREAK_REGEX);
    }

    private static String[] splitColumns(String line) {
        return Arrays.stream(line.split(CSV_DELIMITER_REGEX, PRESERVE_EMPTY_TRAILING_COLUMNS))
                .map(columnValue -> columnValue.trim().replaceAll(SURROUNDING_QUOTES_REGEX, EMPTY_VALUE))
                .toArray(String[]::new);
    }
}
