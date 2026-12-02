"""Helpers reading loosely typed fields from raw MongoDB master documents."""
from app.utils.constants import DEFAULT_CATEGORY_LABEL, PERCENT_LABEL_TEMPLATE, ZERO_AMOUNT


def parse_float(raw_value):
    """Convert a raw document value into a float, treating invalid values as zero.

    Args:
        raw_value (Any): Number, numeric string (Spring stores BigDecimal as text) or None.

    Returns:
        float: Parsed value, or ``ZERO_AMOUNT`` when it cannot be parsed.
    """
    try:
        return float(raw_value)
    except (TypeError, ValueError):
        return ZERO_AMOUNT


def extract_supply_category(document):
    """Read the supply category accepting the snake_case and camelCase field names.

    Args:
        document (dict): Raw supply document.

    Returns:
        str: Supply category or ``DEFAULT_CATEGORY_LABEL`` when missing.
    """
    return (
        document.get("tipo_insumo")
        or document.get("tipoInsumo")
        or document.get("categoria")
        or DEFAULT_CATEGORY_LABEL
    )


def format_percentage(percentage):
    """Render a numeric percentage as the ``"12.5%"`` label used in reports.

    Args:
        percentage (float): Percentage value.

    Returns:
        str: Percentage label.
    """
    return PERCENT_LABEL_TEMPLATE.format(percentage)
