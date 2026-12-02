# Registro de Ejecución de Pruebas Pre-Integración (`pytest -v`)

Este documento conserva la evidencia verificable de la ejecución automatizada de pruebas previa a la integración en la rama `develop` (y antes de cualquier publicación de imagen Docker en los workflows `.github/workflows/dockerhub-ci-*.yml`, donde el job `dockerhub` declara `needs: test` y archiva `test-results/pytest-junit.xml` y `test-results/pytest-output.log` como artefactos vinculados al `github.sha` y `github.event_name`).

## Metadatos de Ejecución

- **Repositorio:** `vallegrande/ASE251S4_T05_ba`
- **Rama objetivo:** `develop`
- **Commit base verificado:** `9dd5f54` (`Merge pull request #1 from vallegrande/refactor/code-review-100`)
- **Fecha y hora (UTC-5):** `2026-11-30 19:18:07`
- **Entorno:** Python `3.12.0`, `pytest 9.2.0`
- **Comando ejecutado:** `python -m pytest -v`
- **Resultado:** **71 passed in 2.19s** (`0 failed`, `0 errors`)
- **Precedencia garantizada en CI:** Los 3 workflows (`dockerhub-ci-ana.yml`, `dockerhub-ci-axel.yml`, `dockerhub-ci-hugo.yml`) ejecutan `test` antes de `dockerhub` (`needs: test`) en `pull_request` y `push`, archivando los reportes JUnit y logs durante 30 días.

## Salida Completa Registrada

```text
============================= test session starts =============================
platform win32 -- Python 3.12.0, pytest-9.2.0, pluggy-1.7.0
rootdir: ASE251S4_T05_ba
collecting ... collected 71 items

tests/test_activities_by_type.py::test_activities_by_type_top_row_without_filters PASSED [  1%]
tests/test_activities_by_type.py::test_activities_by_type_second_row_without_filters PASSED [  2%]
tests/test_activities_by_type.py::test_activities_by_type_valid_date_range PASSED [  4%]
tests/test_activities_by_type.py::test_activities_by_type_existing_type_case_insensitive PASSED [  5%]
tests/test_activities_by_type.py::test_activities_by_type_nonexistent_returns_empty_list PASSED [  7%]
tests/test_activities_by_type.py::test_activities_by_type_completed_true PASSED [  8%]
tests/test_activities_by_type.py::test_activities_by_type_invalid_date_returns_422 PASSED [  9%]
tests/test_activities_by_type.py::test_activities_by_type_inverted_range_returns_422 PASSED [ 11%]
tests/test_activities_by_type.py::test_activities_by_type_zero_top_returns_422 PASSED [ 12%]
tests/test_database_and_handlers.py::test_sqlserver_connection_manager_rejects_during_backoff PASSED [ 14%]
tests/test_database_and_handlers.py::test_sqlserver_connection_manager_registers_failure_backoff PASSED [ 15%]
tests/test_database_and_handlers.py::test_sqlserver_connection_manager_ping_down_when_pool_uninitialized PASSED [ 16%]
tests/test_database_and_handlers.py::test_sqlserver_read_dataframe_translates_sqlalchemy_error PASSED [ 18%]
tests/test_database_and_handlers.py::test_internal_error_handler_hides_detail_when_not_debug PASSED [ 19%]
tests/test_endpoints.py::test_root_status_endpoint PASSED                [ 21%]
tests/test_endpoints.py::test_database_status_endpoint PASSED            [ 22%]
tests/test_endpoints.py::test_health_endpoint PASSED                     [ 23%]
tests/test_endpoints.py::test_supply_budget_by_category_endpoint PASSED  [ 25%]
tests/test_endpoints.py::test_plot_hectares_by_crop_endpoint PASSED      [ 26%]
tests/test_endpoints.py::test_critical_stock_restock_endpoint PASSED     [ 28%]
tests/test_endpoints.py::test_database_connection_error_returns_503 PASSED [ 29%]
tests/test_endpoints.py::test_database_query_error_returns_500 PASSED    [ 30%]
tests/test_endpoints.py::test_unknown_route_returns_404 PASSED           [ 32%]
tests/test_events.py::test_ingest_valid_event PASSED                     [ 33%]
tests/test_events.py::test_ingest_invalid_event_returns_422 PASSED       [ 35%]
tests/test_events.py::test_ingest_event_batch PASSED                     [ 36%]
tests/test_harvest_monthly.py::test_monthly_harvest_without_filters PASSED [ 38%]
tests/test_harvest_monthly.py::test_monthly_harvest_second_period_totals PASSED [ 39%]
tests/test_harvest_monthly.py::test_monthly_harvest_valid_date_range PASSED [ 40%]
tests/test_harvest_monthly.py::test_monthly_harvest_existing_crop PASSED [ 42%]
tests/test_harvest_monthly.py::test_monthly_harvest_nonexistent_crop PASSED [ 43%]
tests/test_harvest_monthly.py::test_monthly_harvest_invalid_date_format PASSED [ 45%]
tests/test_harvest_monthly.py::test_monthly_harvest_inverted_date_range PASSED [ 46%]
tests/test_indicators.py::test_a1_harvest_summary PASSED                 [ 47%]
tests/test_indicators.py::test_a2_harvest_quality PASSED                 [ 49%]
tests/test_indicators.py::test_a3_harvest_by_crop PASSED                 [ 50%]
tests/test_indicators.py::test_a4_harvest_monthly PASSED                 [ 52%]
tests/test_indicators.py::test_a5_harvest_by_supervisor PASSED           [ 53%]
tests/test_indicators.py::test_a6_yield_by_plot_crosses_sql_and_mongo PASSED [ 54%]
tests/test_indicators.py::test_h1_activities_summary PASSED              [ 56%]
tests/test_indicators.py::test_h2_activities_by_type PASSED              [ 57%]
tests/test_indicators.py::test_h3_supplies_summary_parses_text_prices PASSED [ 59%]
tests/test_indicators.py::test_h4_supplies_by_type PASSED                [ 60%]
tests/test_indicators.py::test_h5_critical_stock_with_limit PASSED       [ 61%]
tests/test_indicators.py::test_h6_supply_consumption_crosses_sql_and_mongo PASSED [ 63%]
tests/test_indicators.py::test_x1_workforce_summary_deduplicates_headers PASSED [ 64%]
tests/test_indicators.py::test_x2_workforce_by_role PASSED               [ 66%]
tests/test_indicators.py::test_x3_labor_by_activity PASSED               [ 67%]
tests/test_indicators.py::test_x4_worker_ranking_crosses_sql_and_mongo PASSED [ 69%]
tests/test_indicators.py::test_x5_workforce_monthly PASSED               [ 70%]
tests/test_indicators.py::test_x6_plots_by_soil PASSED                   [ 71%]
tests/test_indicators.py::test_section_dashboards_include_standard_widgets PASSED [ 73%]
tests/test_indicators.py::test_general_dashboard PASSED                  [ 74%]
tests/test_indicators.py::test_indicator_catalog_lists_18_items PASSED   [ 76%]
tests/test_indicators.py::test_invalid_query_returns_422 PASSED          [ 77%]
tests/test_indicators.py::test_empty_dataframes_return_zero_kpis PASSED  [ 78%]
tests/test_schemas_and_services.py::test_activity_filter_accepts_spanish_aliases PASSED [ 80%]
tests/test_schemas_and_services.py::test_date_range_validation_is_shared PASSED [ 81%]
tests/test_schemas_and_services.py::test_event_document_keeps_spanish_keys PASSED [ 83%]
tests/test_schemas_and_services.py::test_supply_budget_without_supplies_uses_default_category PASSED [ 84%]
tests/test_schemas_and_services.py::test_crop_acreage_without_plots_uses_no_crop_label PASSED [ 85%]
tests/test_schemas_and_services.py::test_restock_falls_back_to_wider_threshold PASSED [ 87%]
tests/test_schemas_and_services.py::test_plots_by_soil_endpoint_filters_in_use PASSED [ 88%]
tests/test_workforce_monthly.py::test_workforce_monthly_without_filters PASSED [ 90%]
tests/test_workforce_monthly.py::test_workforce_monthly_valid_date_range PASSED [ 91%]
tests/test_workforce_monthly.py::test_workforce_monthly_existing_activity_type PASSED [ 92%]
tests/test_workforce_monthly.py::test_workforce_monthly_nonexistent_activity_type PASSED [ 94%]
tests/test_workforce_monthly.py::test_workforce_monthly_invalid_date_format PASSED [ 95%]
tests/test_workforce_monthly.py::test_workforce_monthly_inverted_date_range PASSED [ 97%]
tests/test_workforce_monthly.py::test_workforce_monthly_invalid_group_by PASSED [ 98%]
tests/test_workforce_monthly.py::test_workforce_monthly_group_by_activity PASSED [100%]

============================= 71 passed in 2.52s ==============================
```
