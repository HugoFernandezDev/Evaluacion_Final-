package pe.edu.vallegrande.agropacayales.service;

import jakarta.validation.Validator;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templatemode.TemplateMode;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;
import pe.edu.vallegrande.agropacayales.exception.BusinessValidationException;
import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.repository.mongo.PlotRepository;
import pe.edu.vallegrande.agropacayales.repository.mongo.StatusFilteredRepository;
import pe.edu.vallegrande.agropacayales.repository.mongo.SupplyRepository;
import pe.edu.vallegrande.agropacayales.repository.mongo.UserRepository;
import pe.edu.vallegrande.agropacayales.service.impl.PlotServiceImpl;
import pe.edu.vallegrande.agropacayales.service.impl.SupplyServiceImpl;
import pe.edu.vallegrande.agropacayales.service.impl.UserServiceImpl;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper;
import pe.edu.vallegrande.agropacayales.util.EntityReportExporter;
import pe.edu.vallegrande.agropacayales.util.ExportStatus;
import pe.edu.vallegrande.agropacayales.util.ImportLayouts;
import pe.edu.vallegrande.agropacayales.util.ReportLayouts;
import reactor.core.publisher.Flux;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.function.BiFunction;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ExportByStatusServiceTest {

    private static final int ACTIVE_COUNT = 10;
    private static final int INACTIVE_COUNT = 10;
    private static final int FIRST_INDEX = 1;
    private static final int INACTIVE_ID_OFFSET = 100;
    private static final int FIRST_SHEET_INDEX = 0;
    private static final int HEADER_ROW_INDEX = 0;
    private static final int FIRST_DATA_ROW_INDEX = 1;
    private static final int FIRST_COLUMN_INDEX = 0;
    private static final int NOT_FOUND_INDEX = -1;
    private static final int PDF_MAGIC_PREFIX_LENGTH = 5;
    private static final String PDF_MAGIC_PREFIX = "%PDF";
    private static final String STATUS_HEADER = "ESTADO";
    private static final String ACTIVE_LABEL = "ACTIVO";
    private static final String INACTIVE_LABEL = "INACTIVO";
    private static final String TEMPLATE_PREFIX = "templates/";
    private static final String TEMPLATE_SUFFIX = ".html";
    private static final String TEMPLATE_ENCODING = "UTF-8";
    private static final LocalDate SAMPLE_BIRTH_DATE = LocalDate.of(1990, 1, 1);
    private static final LocalDate SAMPLE_HIRE_DATE = LocalDate.of(2024, 1, 1);
    private static final LocalDate SAMPLE_PLANTING_DATE = LocalDate.of(2024, 5, 10);
    private static final BigDecimal SAMPLE_PRICE = new BigDecimal("10.50");
    private static final BigDecimal SAMPLE_AREA = new BigDecimal("12.50");
    private static final Duration TIMEOUT = Duration.ofSeconds(30);
    private static final Validator VALIDATOR = mock(Validator.class);

    private static TemplateEngine templateEngine;

    @BeforeAll
    static void initTemplateEngine() {
        ClassLoaderTemplateResolver resolver = new ClassLoaderTemplateResolver();
        resolver.setPrefix(TEMPLATE_PREFIX);
        resolver.setSuffix(TEMPLATE_SUFFIX);
        resolver.setTemplateMode(TemplateMode.HTML);
        resolver.setCharacterEncoding(TEMPLATE_ENCODING);
        templateEngine = new SpringTemplateEngine();
        templateEngine.setTemplateResolver(resolver);
    }

    private static <T> void stubByStatus(StatusFilteredRepository<T> repository, BiFunction<Integer, Boolean, T> factory) {
        List<T> activeItems = IntStream.rangeClosed(FIRST_INDEX, ACTIVE_COUNT)
                .mapToObj(index -> factory.apply(index, true)).toList();
        List<T> inactiveItems = IntStream.rangeClosed(FIRST_INDEX, INACTIVE_COUNT)
                .mapToObj(index -> factory.apply(INACTIVE_ID_OFFSET + index, false)).toList();
        List<T> allItems = new ArrayList<>(activeItems);
        allItems.addAll(inactiveItems);
        when(repository.findByStatus(true)).thenReturn(Flux.fromIterable(activeItems));
        when(repository.findByStatus(false)).thenReturn(Flux.fromIterable(inactiveItems));
        when(repository.findAll()).thenReturn(Flux.fromIterable(allItems));
    }

    private static <T> void verifyExpectedQuery(StatusFilteredRepository<T> repository, ExportStatus filter) {
        if (filter == ExportStatus.ALL) {
            verify(repository).findAll();
            verify(repository, never()).findByStatus(anyBoolean());
        } else {
            verify(repository).findByStatus(filter == ExportStatus.ACTIVE);
            verify(repository, never()).findAll();
        }
    }

    private static List<String> readExcelStatuses(byte[] excelBytes) throws Exception {
        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(excelBytes))) {
            Sheet sheet = workbook.getSheetAt(FIRST_SHEET_INDEX);
            int statusColumnIndex = findStatusColumnIndex(sheet.getRow(HEADER_ROW_INDEX));
            assertTrue(statusColumnIndex > NOT_FOUND_INDEX, "El Excel debe tener la columna ESTADO");
            List<String> statuses = new ArrayList<>();
            for (int rowIndex = FIRST_DATA_ROW_INDEX; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
                statuses.add(sheet.getRow(rowIndex).getCell(statusColumnIndex).getStringCellValue());
            }
            return statuses;
        }
    }

    private static int findStatusColumnIndex(Row headerRow) {
        for (int columnIndex = FIRST_COLUMN_INDEX; columnIndex < headerRow.getLastCellNum(); columnIndex++) {
            if (STATUS_HEADER.equals(headerRow.getCell(columnIndex).getStringCellValue())) {
                return columnIndex;
            }
        }
        return NOT_FOUND_INDEX;
    }

    private static String extractPdfText(byte[] pdfBytes) throws Exception {
        assertTrue(new String(pdfBytes, 0, PDF_MAGIC_PREFIX_LENGTH).startsWith(PDF_MAGIC_PREFIX),
                "El archivo debe ser un PDF válido");
        try (PDDocument document = PDDocument.load(pdfBytes)) {
            return new PDFTextStripper().getText(document);
        }
    }

    private static long countMatches(List<String> values, String targetValue) {
        return values.stream().filter(targetValue::equals).count();
    }

    private static int expectedActiveRows(ExportStatus filter) {
        return filter == ExportStatus.INACTIVE ? 0 : ACTIVE_COUNT;
    }

    private static int expectedInactiveRows(ExportStatus filter) {
        return filter == ExportStatus.ACTIVE ? 0 : INACTIVE_COUNT;
    }

    private static void verifyExcelExport(byte[] excelBytes, ExportStatus filter) throws Exception {
        List<String> statuses = readExcelStatuses(excelBytes);
        assertEquals(expectedActiveRows(filter) + expectedInactiveRows(filter), statuses.size(), "filas exportadas");
        assertEquals(expectedActiveRows(filter), countMatches(statuses, ACTIVE_LABEL), "filas activas");
        assertEquals(expectedInactiveRows(filter), countMatches(statuses, INACTIVE_LABEL), "filas inactivas");
    }

    private static void verifyPdfExport(byte[] pdfBytes, ExportStatus filter, String masterTitle) throws Exception {
        String text = extractPdfText(pdfBytes);
        int expectedTotal = expectedActiveRows(filter) + expectedInactiveRows(filter);
        assertTrue(text.contains("Reporte de " + masterTitle + " (" + filter.label() + ")"),
                "el título debe incluir el estado: " + text);
        assertTrue(text.contains("Total de registros: " + expectedTotal),
                "debe mostrar el total de registros: " + text);
    }

    @Test
    @DisplayName("ExportStatus.from acepta activos, inactivos y todos (sin importar mayúsculas)")
    void exportStatusAcceptsValidValues() {
        assertEquals(ExportStatus.ACTIVE, ExportStatus.from("activos"));
        assertEquals(ExportStatus.INACTIVE, ExportStatus.from("INACTIVOS"));
        assertEquals(ExportStatus.ALL, ExportStatus.from(" Todos "));
    }

    @Test
    @DisplayName("ExportStatus.from rechaza un valor desconocido")
    void exportStatusRejectsInvalidValue() {
        assertThrows(BusinessValidationException.class, () -> ExportStatus.from("borrados"));
    }

    @Nested
    @DisplayName("Insumos")
    class SuppliesExportTests {

        private final SupplyRepository repository = mock(SupplyRepository.class);
        private final SupplyServiceImpl service = new SupplyServiceImpl(repository,
                new EntityImportMapper<>(VALIDATOR, ImportLayouts.SUPPLIES),
                new EntityReportExporter<>(templateEngine, ReportLayouts.SUPPLIES));

        private Supply buildSupply(int index, boolean status) {
            return Supply.builder().id("INS-" + index).name("Insumo " + index).description("Descripción " + index)
                    .price(SAMPLE_PRICE).stock(INACTIVE_ID_OFFSET + index).measurementUnit("kg")
                    .supplyType("FERTILIZANTE").supplier("Proveedor").presentation("Saco 50kg")
                    .status(status).build();
        }

        @ParameterizedTest
        @EnumSource(ExportStatus.class)
        @DisplayName("Excel de insumos por estado")
        void excel(ExportStatus filter) throws Exception {
            stubByStatus(repository, this::buildSupply);
            verifyExcelExport(service.exportExcel(filter).block(TIMEOUT), filter);
            verifyExpectedQuery(repository, filter);
        }

        @ParameterizedTest
        @EnumSource(ExportStatus.class)
        @DisplayName("PDF de insumos por estado")
        void pdf(ExportStatus filter) throws Exception {
            stubByStatus(repository, this::buildSupply);
            verifyPdfExport(service.exportPdf(filter).block(TIMEOUT), filter, "Insumos");
            verifyExpectedQuery(repository, filter);
        }

        @Test
        @DisplayName("Sin indicar estado se exporta todo (compatibilidad con las rutas anteriores)")
        void withoutStatusExportsAll() throws Exception {
            stubByStatus(repository, this::buildSupply);
            verifyExcelExport(service.exportExcel().block(TIMEOUT), ExportStatus.ALL);
        }
    }

    @Nested
    @DisplayName("Usuarios")
    class UsersExportTests {

        private final UserRepository repository = mock(UserRepository.class);
        private final UserServiceImpl service = new UserServiceImpl(repository,
                new EntityImportMapper<>(VALIDATOR, ImportLayouts.USERS),
                new EntityReportExporter<>(templateEngine, ReportLayouts.USERS));

        private User buildUser(int index, boolean status) {
            return User.builder().id("USR-" + index).firstName("Nombre" + index).lastName("Apellido" + index)
                    .email("usuario" + index + "@agro.com").role("OPERARIO")
                    .birthDate(SAMPLE_BIRTH_DATE).hireDate(SAMPLE_HIRE_DATE)
                    .status(status).build();
        }

        @ParameterizedTest
        @EnumSource(ExportStatus.class)
        @DisplayName("Excel de usuarios por estado")
        void excel(ExportStatus filter) throws Exception {
            stubByStatus(repository, this::buildUser);
            verifyExcelExport(service.exportExcel(filter).block(TIMEOUT), filter);
            verifyExpectedQuery(repository, filter);
        }

        @ParameterizedTest
        @EnumSource(ExportStatus.class)
        @DisplayName("PDF de usuarios por estado")
        void pdf(ExportStatus filter) throws Exception {
            stubByStatus(repository, this::buildUser);
            verifyPdfExport(service.exportPdf(filter).block(TIMEOUT), filter, "Usuarios");
        }
    }

    @Nested
    @DisplayName("Parcelas")
    class PlotsExportTests {

        private final PlotRepository repository = mock(PlotRepository.class);
        private final PlotServiceImpl service = new PlotServiceImpl(repository,
                new EntityImportMapper<>(VALIDATOR, ImportLayouts.PLOTS),
                new EntityReportExporter<>(templateEngine, ReportLayouts.PLOTS));

        private Plot buildPlot(int index, boolean status) {
            return Plot.builder().id("PARC-" + index).name("Parcela " + index).location("Sector " + index)
                    .areaHectares(SAMPLE_AREA).soilType("Arcilloso").responsible("Responsable " + index)
                    .irrigationStatus("Completo").lastPlantingDate(SAMPLE_PLANTING_DATE)
                    .estimatedProduction("50 toneladas").currentCrop("Maíz").observations("Sin observaciones")
                    .inUse(false).status(status).build();
        }

        @ParameterizedTest
        @EnumSource(ExportStatus.class)
        @DisplayName("Excel de parcelas por estado")
        void excel(ExportStatus filter) throws Exception {
            stubByStatus(repository, this::buildPlot);
            verifyExcelExport(service.exportExcel(filter).block(TIMEOUT), filter);
            verifyExpectedQuery(repository, filter);
        }

        @ParameterizedTest
        @EnumSource(ExportStatus.class)
        @DisplayName("PDF de parcelas por estado")
        void pdf(ExportStatus filter) throws Exception {
            stubByStatus(repository, this::buildPlot);
            verifyPdfExport(service.exportPdf(filter).block(TIMEOUT), filter, "Parcelas");
        }
    }
}
