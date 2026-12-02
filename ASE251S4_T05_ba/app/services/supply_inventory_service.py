"""Supply inventory, critical stock, and consumption analytics service (MongoDB + SQL Server)."""
from app.repositories.mongodb.master_repository import master_repository
from app.repositories.sqlserver.transaction_repository import transaction_repository
from app.utils.constants import (
    DEFAULT_CRITICAL_STOCK_LIMIT,
    DEFAULT_DECIMAL_PLACES,
    DEFAULT_TOP_LIMIT,
    MISSING_SUPPLY_LABEL,
    NO_STOCK_UNITS,
    ZERO_AMOUNT,
)
from app.utils.dataframe import apply_optional_top, coerce_numeric_columns, compute_percentage, to_records

CRITICAL_STOCK_COLUMNS = [
    "id",
    "nombre",
    "tipo_insumo",
    "stock",
    "unidad_medida",
    "precio",
    "proveedor",
]

EMPTY_SUPPLIES_SUMMARY = {
    "total_insumos": 0,
    "stock_total_unidades": NO_STOCK_UNITS,
    "valor_total_inventario": ZERO_AMOUNT,
    "insumos_stock_critico": 0,
    "precio_promedio": ZERO_AMOUNT,
}


def _enrich_consumption_turnover(merged_frame):
    """Fill missing supply data and add the stock turnover index.

    Args:
        merged_frame (pd.DataFrame): Consumption lines merged with supply stock.

    Returns:
        pd.DataFrame: Rows with turnover percentage, sorted by spending.
    """
    merged_frame["nombre"] = merged_frame["nombre"].fillna(MISSING_SUPPLY_LABEL)
    merged_frame["stock"] = merged_frame["stock"].fillna(NO_STOCK_UNITS)
    # Turnover index measures consumed volume relative to total available stock
    merged_frame["indice_rotacion_pct"] = [
        compute_percentage(consumed, consumed + remaining)
        for consumed, remaining in zip(merged_frame["cantidad_consumida"], merged_frame["stock"])
    ]
    return merged_frame.sort_values("gasto_total", ascending=False)


class SupplyInventoryService:
    """Computes supply inventory valuation, critical stock, and consumption turnover metrics."""

    def _load_active_supplies(self, supply_type=None):
        """Load active supplies, optionally restricted to one category.

        Args:
            supply_type (str | None): Optional supply category, compared case-insensitively.

        Returns:
            pd.DataFrame: Active supply rows.
        """
        supplies_frame = master_repository.fetch_supplies()
        active_frame = supplies_frame[supplies_frame["estado"]]
        if supply_type:
            normalized_type = supply_type.strip().upper()
            active_frame = active_frame[active_frame["tipo_insumo"].str.upper() == normalized_type]
        return active_frame

    def get_supplies_summary(self, filters=None):
        """Compute summary KPI cards for active agricultural supply inventory.

        Args:
            filters (SupplySummaryQuery | None): Optional threshold and supply type filters.

        Returns:
            dict: Inventory count, stock units, valuation, and critical stock counts.
        """
        critical_limit = getattr(filters, "stock_limit", DEFAULT_CRITICAL_STOCK_LIMIT)
        supplies_frame = self._load_active_supplies(getattr(filters, "supply_type", None))
        if supplies_frame.empty:
            return dict(EMPTY_SUPPLIES_SUMMARY)
        return {
            "total_insumos": int(len(supplies_frame)),
            "stock_total_unidades": int(supplies_frame["stock"].sum()),
            "valor_total_inventario": round(
                float(supplies_frame["valor_inventario"].sum()), DEFAULT_DECIMAL_PLACES
            ),
            "insumos_stock_critico": int((supplies_frame["stock"] <= critical_limit).sum()),
            "precio_promedio": round(float(supplies_frame["precio"].mean()), DEFAULT_DECIMAL_PLACES),
        }

    def get_supplies_by_type(self, filters=None):
        """Group active supplies by category and calculate value distribution share.

        Args:
            filters (SupplyByTypeQuery | None): Optional supply category and top limit.

        Returns:
            list[dict]: Supply category valuation rows.
        """
        supplies_frame = self._load_active_supplies(getattr(filters, "supply_type", None))
        if supplies_frame.empty:
            return []
        grouped_frame = (
            supplies_frame.groupby("tipo_insumo", as_index=False)
            .agg(
                total_items=("id", "count"),
                stock_acumulado=("stock", "sum"),
                valor_acumulado=("valor_inventario", "sum"),
            )
            .sort_values("valor_acumulado", ascending=False)
        )
        total_value = grouped_frame["valor_acumulado"].sum()
        grouped_frame["porcentaje_valor"] = [
            compute_percentage(category_value, total_value)
            for category_value in grouped_frame["valor_acumulado"]
        ]
        return to_records(apply_optional_top(grouped_frame, filters))

    def get_critical_stock(self, filters=None):
        """List active supplies whose current stock is at or below the critical threshold.

        Args:
            filters (CriticalStockQuery | None): Optional limit, supply type, and top rows.

        Returns:
            list[dict]: Critical stock supply records ordered by lowest stock first.
        """
        critical_limit = getattr(filters, "stock_limit", DEFAULT_CRITICAL_STOCK_LIMIT)
        supplies_frame = self._load_active_supplies(getattr(filters, "supply_type", None))
        critical_frame = supplies_frame[supplies_frame["stock"] <= critical_limit].sort_values(
            "stock"
        )
        sliced_frame = apply_optional_top(critical_frame, filters)
        return to_records(sliced_frame[CRITICAL_STOCK_COLUMNS])

    def get_supply_consumption(self, filters=None):
        """Cross SQL Server consumption lines with MongoDB supplies to compute turnover.

        Args:
            filters (SupplyConsumptionQuery | None): Optional top count and activity filter.

        Returns:
            list[dict]: Top consumed supplies with total spend and turnover percentage.
        """
        top_limit = getattr(filters, "top", DEFAULT_TOP_LIMIT)
        consumption_frame = transaction_repository.fetch_supply_consumption(
            activity_type=getattr(filters, "activity_type", None)
        )
        consumption_frame = coerce_numeric_columns(consumption_frame, ["cantidad", "subtotal"])
        if consumption_frame.empty:
            return []
        grouped_frame = consumption_frame.groupby("id_insumo", as_index=False).agg(
            cantidad_consumida=("cantidad", "sum"),
            gasto_total=("subtotal", "sum"),
            veces_usado=("id_detalle", "count"),
        )
        catalog_frame = master_repository.fetch_supplies()[
            ["id", "nombre", "tipo_insumo", "stock", "unidad_medida"]
        ]
        merged_frame = grouped_frame.merge(
            catalog_frame, how="left", left_on="id_insumo", right_on="id"
        ).drop(columns=["id"])
        return to_records(_enrich_consumption_turnover(merged_frame).head(top_limit))


supply_inventory_service = SupplyInventoryService()
