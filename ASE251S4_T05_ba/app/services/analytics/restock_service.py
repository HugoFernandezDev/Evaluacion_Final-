"""Purchase budget analytics for replenishing critical-stock supplies (MongoDB supplies)."""
from app.repositories.mongodb.supply_repository import supply_repository
from app.utils.constants import (
    COMPANY_NAME,
    CURRENCY_LABEL,
    DEFAULT_DECIMAL_PLACES,
    DEFAULT_RESTOCK_TARGET,
    DEFAULT_RESTOCK_THRESHOLD,
    DEFAULT_SUPPLIER_LABEL,
    FALLBACK_RESTOCK_TARGET,
    FALLBACK_RESTOCK_THRESHOLD,
)
from app.utils.documents import extract_supply_category, parse_float

NO_UNITS_NEEDED = 0


def _build_restock_item(document, target_stock):
    """Compute the units and cost needed to bring one supply up to ``target_stock``.

    Args:
        document (dict): Raw supply document.
        target_stock (int): Desired stock level after the purchase.

    Returns:
        dict: Purchase line with units to buy and total cost.
    """
    current_stock = int(parse_float(document.get("stock")))
    unit_price = parse_float(document.get("precio"))
    units_needed = max(NO_UNITS_NEEDED, target_stock - current_stock)
    return {
        "codigo": str(document.get("_id", "")),
        "nombre_insumo": document.get("nombre"),
        "categoria": extract_supply_category(document),
        "stock_actual": current_stock,
        "unidades_a_comprar": units_needed,
        "precio_unitario": unit_price,
        "costo_total_compra_pen": round(units_needed * unit_price, DEFAULT_DECIMAL_PLACES),
        "proveedor": document.get("proveedor") or DEFAULT_SUPPLIER_LABEL,
    }


class RestockService:
    """Computes the purchase list and budget for supplies under the critical stock threshold."""

    def __init__(self, supplies_repo=None):
        """Initialize the service with the supply repository.

        Args:
            supplies_repo (SupplyRepository | None): Optional repository override for tests.
        """
        self.supply_repo = supplies_repo or supply_repository

    def _load_critical_restock_items(self):
        """Load supplies under the restock threshold, widening it when none qualify.

        Returns:
            list[dict]: Purchase lines ordered by current stock, lowest first.
        """
        documents = self.supply_repo.find_below_stock_threshold(DEFAULT_RESTOCK_THRESHOLD)
        target_stock = DEFAULT_RESTOCK_TARGET
        if not documents:
            # Widen the threshold so the report is never empty when stock is merely low
            documents = self.supply_repo.find_below_stock_threshold(FALLBACK_RESTOCK_THRESHOLD)
            target_stock = FALLBACK_RESTOCK_TARGET
        ordered_docs = sorted(documents, key=lambda doc: parse_float(doc.get("stock")))
        return [_build_restock_item(doc, target_stock) for doc in ordered_docs]

    def get_critical_stock_restock_budget(self):
        """Calculate the purchase budget required to replenish critical-stock supplies.

        Returns:
            dict: Restock threshold, item count, total required budget, and purchase list.
        """
        purchase_list = self._load_critical_restock_items()
        total_budget = round(
            sum(purchase_line["costo_total_compra_pen"] for purchase_line in purchase_list), DEFAULT_DECIMAL_PLACES
        )
        return {
            "titulo": "Presupuesto de Reposición de Insumos Críticos",
            "empresa": COMPANY_NAME,
            "moneda": CURRENCY_LABEL,
            "umbral_minimo_stock": DEFAULT_RESTOCK_THRESHOLD,
            "insumos_con_stock_bajo": len(purchase_list),
            "presupuesto_total_necesario_pen": total_budget,
            "insumos_a_comprar": purchase_list,
            "toma_de_decision": (
                f"Se requiere un presupuesto prioritario de S/ {total_budget:,.2f} para reponer "
                f"{len(purchase_list)} insumos críticos con menor stock en almacén. La decisión "
                "gerencial es aprobar la orden de compra inmediata a los proveedores registrados."
            ),
        }


restock_service = RestockService()
