package pe.edu.vallegrande.agropacayales.util;

import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;
import pe.edu.vallegrande.agropacayales.repository.mongo.StatusFilteredRepository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.List;

public final class EntityReportExporter<T> {

    private static final String FILTER_VARIABLE = "filtro";
    private static final String TOTAL_VARIABLE = "total";

    private final TemplateEngine templateEngine;
    private final ReportLayout<T> layout;

    public EntityReportExporter(TemplateEngine templateEngine, ReportLayout<T> layout) {
        this.templateEngine = templateEngine;
        this.layout = layout;
    }

    public Mono<byte[]> exportExcel(StatusFilteredRepository<T> repository, ExportStatus filter) {
        return findByFilter(repository, filter).flatMap(this::renderExcel);
    }

    public Mono<byte[]> exportPdf(StatusFilteredRepository<T> repository, ExportStatus filter) {
        return findByFilter(repository, filter).flatMap(items -> renderPdf(items, filter));
    }

    private Mono<List<T>> findByFilter(StatusFilteredRepository<T> repository, ExportStatus filter) {
        Flux<T> source = filter.select(repository::findByStatus, repository::findAll);
        return source.collectList();
    }

    // POI and the PDF renderer block; keep them off the event loop.
    private Mono<byte[]> renderExcel(List<T> items) {
        return Mono.fromCallable(() -> DocumentReportGenerator.generateExcel(
                        layout.sheetTitle(), layout.headers(), items.stream().map(layout::toRow).toList()))
                .subscribeOn(Schedulers.boundedElastic());
    }

    private Mono<byte[]> renderPdf(List<T> items, ExportStatus filter) {
        return Mono.fromCallable(() -> DocumentReportGenerator.renderHtmlToPdf(
                        templateEngine.process(layout.templateName(), buildTemplateContext(items, filter))))
                .subscribeOn(Schedulers.boundedElastic());
    }

    private Context buildTemplateContext(List<T> items, ExportStatus filter) {
        Context templateContext = new Context();
        templateContext.setVariable(layout.itemsVariable(), items);
        templateContext.setVariable(FILTER_VARIABLE, filter.label());
        templateContext.setVariable(TOTAL_VARIABLE, items.size());
        return templateContext;
    }
}
