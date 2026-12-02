"""Catalog of all domain analytics indicators exposed by the backend."""
from app.utils.constants import (
    FIELD_OPERATIONS_ROUTE_PREFIX,
    HARVEST_ROUTE_PREFIX,
    WORKFORCE_ROUTE_PREFIX,
)

INDICATOR_CATALOG = {
    "Ana Félix - Cosechas y Rendimiento": [
        {"codigo": "A1", "endpoint": f"{HARVEST_ROUTE_PREFIX}/resumen", "visual": "cards"},
        {"codigo": "A2", "endpoint": f"{HARVEST_ROUTE_PREFIX}/calidad", "visual": "gráfico circular"},
        {"codigo": "A3", "endpoint": f"{HARVEST_ROUTE_PREFIX}/por-cultivo", "visual": "gráfico de barras"},
        {"codigo": "A4", "endpoint": f"{HARVEST_ROUTE_PREFIX}/mensual", "visual": "línea / barras"},
        {"codigo": "A5", "endpoint": f"{HARVEST_ROUTE_PREFIX}/por-responsable", "visual": "tabla"},
        {"codigo": "A6", "endpoint": f"{HARVEST_ROUTE_PREFIX}/rendimiento-parcela", "visual": "tabla (SQL + Mongo)"},
    ],
    "Hugo Fernández - Actividades e Insumos": [
        {"codigo": "H1", "endpoint": f"{FIELD_OPERATIONS_ROUTE_PREFIX}/actividades/resumen", "visual": "cards"},
        {"codigo": "H2", "endpoint": f"{FIELD_OPERATIONS_ROUTE_PREFIX}/actividades/por-tipo", "visual": "gráfico de barras"},
        {"codigo": "H3", "endpoint": f"{FIELD_OPERATIONS_ROUTE_PREFIX}/insumos/resumen", "visual": "cards"},
        {"codigo": "H4", "endpoint": f"{FIELD_OPERATIONS_ROUTE_PREFIX}/insumos/por-tipo", "visual": "gráfico circular"},
        {"codigo": "H5", "endpoint": f"{FIELD_OPERATIONS_ROUTE_PREFIX}/insumos/stock-critico", "visual": "tabla"},
        {"codigo": "H6", "endpoint": f"{FIELD_OPERATIONS_ROUTE_PREFIX}/insumos/consumo", "visual": "tabla (SQL + Mongo)"},
    ],
    "Axel Huapaya - Personal y Mano de Obra": [
        {"codigo": "X1", "endpoint": f"{WORKFORCE_ROUTE_PREFIX}/resumen", "visual": "cards"},
        {"codigo": "X2", "endpoint": f"{WORKFORCE_ROUTE_PREFIX}/por-rol", "visual": "gráfico circular"},
        {"codigo": "X3", "endpoint": f"{WORKFORCE_ROUTE_PREFIX}/mano-obra-por-actividad", "visual": "gráfico de barras"},
        {"codigo": "X4", "endpoint": f"{WORKFORCE_ROUTE_PREFIX}/ranking-trabajadores", "visual": "tabla (SQL + Mongo)"},
        {"codigo": "X5", "endpoint": f"{WORKFORCE_ROUTE_PREFIX}/mensual", "visual": "línea / barras"},
        {"codigo": "X6", "endpoint": f"{WORKFORCE_ROUTE_PREFIX}/parcelas-por-suelo", "visual": "barras"},
    ],
}
