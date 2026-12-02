package pe.edu.vallegrande.agropacayales.util;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class ExcelRowParser {

    private static final String EMPTY_VALUE = "";
    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int FIRST_SHEET_INDEX = 0;
    private static final int FIRST_COLUMN_INDEX = 0;

    private ExcelRowParser() {
    }

    public static List<String[]> parseRows(byte[] fileBytes, int totalColumns) throws IOException {
        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(fileBytes))) {
            return readSheetRows(workbook.getSheetAt(FIRST_SHEET_INDEX), totalColumns);
        }
    }

    private static List<String[]> readSheetRows(Sheet sheet, int totalColumns) {
        DataFormatter dataFormatter = new DataFormatter();
        List<String[]> parsedRows = new ArrayList<>();
        for (int rowIndex = FIRST_DATA_ROW_INDEX; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
            Row sheetRow = sheet.getRow(rowIndex);
            if (sheetRow == null) {
                continue;
            }
            String[] rowValues = extractRowCells(sheetRow, totalColumns, dataFormatter);
            if (!isBlankRow(rowValues)) {
                parsedRows.add(rowValues);
            }
        }
        return parsedRows;
    }

    private static boolean isBlankRow(String[] rowValues) {
        return Arrays.stream(rowValues).allMatch(String::isBlank);
    }

    private static String[] extractRowCells(Row sheetRow, int totalColumns, DataFormatter dataFormatter) {
        String[] rowValues = new String[totalColumns];
        for (int cellIndex = FIRST_COLUMN_INDEX; cellIndex < totalColumns; cellIndex++) {
            rowValues[cellIndex] = extractCellValue(sheetRow.getCell(cellIndex), dataFormatter);
        }
        return rowValues;
    }

    private static String extractCellValue(Cell cell, DataFormatter dataFormatter) {
        if (cell == null) {
            return EMPTY_VALUE;
        }
        if (cell.getCellType() == CellType.NUMERIC && DateUtil.isCellDateFormatted(cell)) {
            return cell.getLocalDateTimeCellValue().toLocalDate().toString();
        }
        return dataFormatter.formatCellValue(cell).trim();
    }
}
