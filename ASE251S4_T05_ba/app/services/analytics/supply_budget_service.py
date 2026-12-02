"""Supply inventory budget analytics grouped by category (MongoDB supplies)."""
from collections import defaultdict
from app.repositories.mongodb.supply_repository import supply_repository
from app.utils.constants import (
    COMPANY_NAME,
    CURRENCY_LABEL,
    DEFAULT_DECIMAL_PLACES,
    DEFAULT_LEAD_SUPPLY_CATEGORY,
    PERCENTAGE_ONE_DECIMAL,
    ZERO_PERCENT_LABEL,
)
from app.utils.dataframe import compute_percentage
from app.utils.documents import extract_supply_category, format_percentage, parse_float


def _aggregate_supplies_by_category(documents):
    """Accumulate item count, stock, budget and price sum per supply category.

    Args:
        documents (list[dict]): Raw supply documents with positive stock.

    Returns:
        list[tuple[str, dict]]: Category metrics sorted by budget, highest first.
    """
    buckets = defaultdict(lambda: {"items": 0, "stock": 0, "budget": 0.0, "price_sum": 0.0})
    for document in documents:
        stock_units = int(parse_float(document.get("stock")))
        unit_price = parse_float(document.get("precio"))
        bucket = buckets[extract_supply_category(document)]
        bucket["items"] += 1
        bucket["stock"] += stock_units
        bucket["budget"] += unit_price * stock_units
        bucket["price_sum"] += unit_price
    return sorted(buckets.items(), key=lambda pair: pair[1]["budget"], reverse=True)


def _build_category_row(category, metrics, total_budget):
    """Build the report row for one supply category.

    Args:
        category (str): Supply category name.
        metrics (dict): Aggregated metrics for the category.
        total_budget (float): Budget across all categories.

    Returns:
        dict: Category row with budget share and average price.
    """
    category_budget = round(metrics["budget"], DEFAULT_DECIMAL_PLACES)
    share_pct = compute_percentage(category_budget, total_budget, decimals=PERCENTAGE_ONE_DECIMAL)
    return {
        "categoria": category,
        "productos_diferentes": metrics["items"],
        "unidades_en_stock": metrics["stock"],
        "precio_promedio": round(metrics["price_sum"] / metrics["items"], DEFAULT_DECIMAL_PLACES),
        "gasto_total_pen": category_budget,
        "porcentaje": format_percentage(share_pct),
    }


def _summarize_top_category(breakdown):
    """Extract the leading category summary from the sorted breakdown.

    Args:
        breakdown (list[dict]): Category rows sorted by budget.

    Returns:
        dict | None: Leading category summary, or None when there are no rows.
    """
    if not breakdown:
        return None
    top_row = breakdown[0]
    return {
        "categoria": top_row["categoria"],
        "gasto_total_pen": top_row["gasto_total_pen"],
        "porcentaje_del_total": top_row["porcentaje"],
    }


class SupplyBudgetService:
    """Computes the inventory budget and its distribution by supply category."""

    def __init__(self, supplies_repo=None):
        """Initialize the service with the supply repository.

        Args:
            supplies_repo (SupplyRepository | None): Optional repository override for tests.
        """
        self.supply_repo = supplies_repo or supply_repository

    def get_supply_budget_by_category(self):
        """Compute total inventory budget and category spending distribution.

        Returns:
            dict: Budget totals, leading category, category breakdown, and recommendation.
        """
        sorted_buckets = _aggregate_supplies_by_category(self.supply_repo.find_all_with_positive_stock())
        total_budget = sum(metrics["budget"] for _, metrics in sorted_buckets)
        breakdown = [_build_category_row(name, metrics, total_budget) for name, metrics in sorted_buckets]
        top_category = _summarize_top_category(breakdown)
        lead_name = top_category["categoria"] if top_category else DEFAULT_LEAD_SUPPLY_CATEGORY
        lead_pct = top_category["porcentaje_del_total"] if top_category else ZERO_PERCENT_LABEL
        return {
            "titulo": "Presupuesto de Insumos por Categoría",
            "empresa": COMPANY_NAME,
            "moneda": CURRENCY_LABEL,
            "presupuesto_total_insumos_pen": round(total_budget, DEFAULT_DECIMAL_PLACES),
            "total_unidades_almacen": sum(metrics["stock"] for _, metrics in sorted_buckets),
            "categoria_con_mas_gasto": top_category,
            "detalle_por_categoria": breakdown,
            "toma_de_decision": (
                f"La categoría '{lead_name}' representa el {lead_pct} de todo el gasto en insumos. "
                "Se recomienda regular nuevas adquisiciones de fertilizantes y redireccionar la "
                "liquidez hacia protectores foliares y bioestimulantes."
            ),
        }


supply_budget_service = SupplyBudgetService()
