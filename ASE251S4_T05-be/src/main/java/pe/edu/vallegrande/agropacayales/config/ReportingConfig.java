package pe.edu.vallegrande.agropacayales.config;

import jakarta.validation.Validator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.thymeleaf.TemplateEngine;
import pe.edu.vallegrande.agropacayales.model.Plot;
import pe.edu.vallegrande.agropacayales.model.Supply;
import pe.edu.vallegrande.agropacayales.model.User;
import pe.edu.vallegrande.agropacayales.util.EntityImportMapper;
import pe.edu.vallegrande.agropacayales.util.EntityReportExporter;
import pe.edu.vallegrande.agropacayales.util.ImportLayouts;
import pe.edu.vallegrande.agropacayales.util.ReportLayouts;

@Configuration
public class ReportingConfig {

    @Bean
    public EntityReportExporter<Plot> plotReportExporter(TemplateEngine templateEngine) {
        return new EntityReportExporter<>(templateEngine, ReportLayouts.PLOTS);
    }

    @Bean
    public EntityReportExporter<Supply> supplyReportExporter(TemplateEngine templateEngine) {
        return new EntityReportExporter<>(templateEngine, ReportLayouts.SUPPLIES);
    }

    @Bean
    public EntityReportExporter<User> userReportExporter(TemplateEngine templateEngine) {
        return new EntityReportExporter<>(templateEngine, ReportLayouts.USERS);
    }

    @Bean
    public EntityImportMapper<Plot> plotImportMapper(Validator validator) {
        return new EntityImportMapper<>(validator, ImportLayouts.PLOTS);
    }

    @Bean
    public EntityImportMapper<Supply> supplyImportMapper(Validator validator) {
        return new EntityImportMapper<>(validator, ImportLayouts.SUPPLIES);
    }

    @Bean
    public EntityImportMapper<User> userImportMapper(Validator validator) {
        return new EntityImportMapper<>(validator, ImportLayouts.USERS);
    }
}
