"""Farm budget, crop acreage, and critical restock analytics endpoints."""
from http import HTTPStatus
from flask import Blueprint, jsonify
from app.services.analytics.crop_acreage_service import crop_acreage_service
from app.services.analytics.restock_service import restock_service
from app.services.analytics.supply_budget_service import supply_budget_service

analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.route("/analytics/presupuesto/insumos-categoria", methods=["GET"])
@analytics_bp.route("/api/v1/analytics/presupuesto/insumos-categoria", methods=["GET"])
@analytics_bp.route("/analytics/presupuesto/insumos", methods=["GET"])
@analytics_bp.route("/api/v1/analytics/presupuesto/insumos", methods=["GET"])
@analytics_bp.route("/analytics/presupuesto/almacen-categorias", methods=["GET"])
@analytics_bp.route("/analytics/insumos/valorizacion", methods=["GET"])
def supply_budget_by_category():
    """Return agricultural supply budget distribution grouped by category.

    Returns:
        tuple[Response, int]: Category budget breakdown and HTTP 200 status.
    """
    payload = supply_budget_service.get_supply_budget_by_category()
    return jsonify(payload), HTTPStatus.OK


@analytics_bp.route("/analytics/presupuesto/parcelas-cultivo", methods=["GET"])
@analytics_bp.route("/api/v1/analytics/presupuesto/parcelas-cultivo", methods=["GET"])
@analytics_bp.route("/analytics/presupuesto/parcelas", methods=["GET"])
@analytics_bp.route("/api/v1/analytics/presupuesto/parcelas", methods=["GET"])
@analytics_bp.route("/analytics/presupuesto/costos-parcelas", methods=["GET"])
@analytics_bp.route("/analytics/parcelas/rendimiento", methods=["GET"])
def plot_hectares_by_crop():
    """Return cultivated acreage distribution grouped by crop variety.

    Returns:
        tuple[Response, int]: Crop acreage breakdown and HTTP 200 status.
    """
    payload = crop_acreage_service.get_plot_hectares_by_crop()
    return jsonify(payload), HTTPStatus.OK


@analytics_bp.route("/analytics/presupuesto/stock-critico", methods=["GET"])
@analytics_bp.route("/api/v1/analytics/presupuesto/stock-critico", methods=["GET"])
@analytics_bp.route("/analytics/presupuesto/proyeccion-compras", methods=["GET"])
@analytics_bp.route("/api/v1/analytics/presupuesto/proyeccion-compras", methods=["GET"])
@analytics_bp.route("/analytics/presupuesto/cosecha-ganancia", methods=["GET"])
@analytics_bp.route("/analytics/insumos/stock-critico", methods=["GET"])
def critical_stock_restock_budget():
    """Return projected purchase budget required to replenish low-stock supplies.

    Returns:
        tuple[Response, int]: Restock projection payload and HTTP 200 status.
    """
    payload = restock_service.get_critical_stock_restock_budget()
    return jsonify(payload), HTTPStatus.OK
