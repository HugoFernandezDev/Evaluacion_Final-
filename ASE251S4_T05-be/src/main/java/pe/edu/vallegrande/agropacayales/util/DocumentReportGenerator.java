package pe.edu.vallegrande.agropacayales.util;

import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

public final class DocumentReportGenerator {

    private static final int HEADER_ROW_INDEX = 0;
    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int FIRST_COLUMN_INDEX = 0;
    private static final String EMPTY_CELL = "";
    private static final String BOOLEAN_TRUE_LABEL = "SI";
    private static final String BOOLEAN_FALSE_LABEL = "NO";

    private DocumentReportGenerator() {
    }

    public static byte[] generateExcel(String sheetTitle, String[] headers, List<Object[]> rows) throws IOException {
        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet(sheetTitle);
            writeHeaders(sheet, headers, createHeaderStyle(workbook));
            writeRows(sheet, rows);
            for (int columnIndex = FIRST_COLUMN_INDEX; columnIndex < headers.length; columnIndex++) {
                sheet.autoSizeColumn(columnIndex);
            }
            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            workbook.write(outputStream);
            return outputStream.toByteArray();
        }
    }

    public static byte[] renderHtmlToPdf(String htmlContent) throws IOException {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        PdfRendererBuilder pdfRendererBuilder = new PdfRendererBuilder();
        pdfRendererBuilder.useFastMode();
        // Templates use no relative resources, so no base URI is needed.
        pdfRendererBuilder.withHtmlContent(htmlContent, null);
        pdfRendererBuilder.toStream(outputStream);
        pdfRendererBuilder.run();
        return outputStream.toByteArray();
    }

    private static CellStyle createHeaderStyle(Workbook workbook) {
        CellStyle headerStyle = workbook.createCellStyle();
        Font boldFont = workbook.createFont();
        boldFont.setBold(true);
        headerStyle.setFont(boldFont);
        return headerStyle;
    }

    private static void writeHeaders(Sheet sheet, String[] headers, CellStyle headerStyle) {
        Row headerRow = sheet.createRow(HEADER_ROW_INDEX);
        for (int columnIndex = FIRST_COLUMN_INDEX; columnIndex < headers.length; columnIndex++) {
            Cell cell = headerRow.createCell(columnIndex);
            cell.setCellValue(headers[columnIndex]);
            cell.setCellStyle(headerStyle);
        }
    }

    private static void writeRows(Sheet sheet, List<Object[]> rows) {
        int rowIndex = FIRST_DATA_ROW_INDEX;
        for (Object[] rowValues : rows) {
            Row dataRow = sheet.createRow(rowIndex++);
            for (int columnIndex = FIRST_COLUMN_INDEX; columnIndex < rowValues.length; columnIndex++) {
                writeCell(dataRow.createCell(columnIndex), rowValues[columnIndex]);
            }
        }
    }

    private static void writeCell(Cell cell, Object cellValue) {
        if (cellValue == null) {
            cell.setCellValue(EMPTY_CELL);
        } else if (cellValue instanceof Number numericValue) {
            cell.setCellValue(numericValue.doubleValue());
        } else if (cellValue instanceof Boolean booleanValue) {
            cell.setCellValue(Boolean.TRUE.equals(booleanValue) ? BOOLEAN_TRUE_LABEL : BOOLEAN_FALSE_LABEL);
        } else {
            cell.setCellValue(cellValue.toString());
        }
    }
}
