"""Shared DataFrame normalization helpers for MongoDB master collections."""
import re
import pandas as pd
from app.utils.constants import (
    DEFAULT_MISSING_LABEL,
    TONS_TO_KILOS_FACTOR,
    UNKNOWN_PRODUCTION_KILOS,
    ZERO_AMOUNT,
)

NUMERIC_PATTERN = re.compile(r"(\d+(?:[.,]\d+)?)")


def ensure_columns(source_dataframe, column_names):
    """Ensure all expected columns exist on a DataFrame, filling missing ones with None.

    Args:
        source_dataframe (pd.DataFrame | None): Input DataFrame to normalize.
        column_names (Iterable[str]): Required column names.

    Returns:
        pd.DataFrame: Copy of the DataFrame containing all required columns.
    """
    normalized = source_dataframe.copy() if source_dataframe is not None else pd.DataFrame()
    for column_name in column_names:
        if column_name not in normalized.columns:
            normalized[column_name] = None
    return normalized


def to_numeric_series(series, default_value=ZERO_AMOUNT):
    """Coerce a Series to numeric values (Spring stores BigDecimal as text in MongoDB).

    Args:
        series (pd.Series): Raw Series containing numbers or numeric strings.
        default_value (float): Value used when parsing fails.

    Returns:
        pd.Series: Numeric Series without NaN values.
    """
    return pd.to_numeric(series, errors="coerce").fillna(default_value)


def to_boolean_series(series, default_value=True):
    """Normalize a Series into Python booleans with a fallback for null entries.

    Args:
        series (pd.Series): Raw Series of boolean-like values.
        default_value (bool): Fallback value for missing entries.

    Returns:
        pd.Series: Normalized boolean Series.
    """
    return series.apply(
        lambda cell: default_value if cell is None or (isinstance(cell, float) and pd.isna(cell)) else bool(cell)
    )


def to_text_series(series, default_value=DEFAULT_MISSING_LABEL):
    """Normalize a Series into trimmed non-empty strings.

    Args:
        series (pd.Series): Raw text Series.
        default_value (str): Fallback label for blank or missing entries.

    Returns:
        pd.Series: Trimmed string Series.
    """
    return series.apply(
        lambda cell: default_value
        if cell is None or (isinstance(cell, float) and pd.isna(cell)) or str(cell).strip() == ""
        else str(cell).strip()
    )


def parse_production_to_kilos(raw_value):
    """Parse free-text estimated production strings (tons or kg) into kilograms.

    Args:
        raw_value (Any): Text such as ``'50 toneladas'`` or ``'1200 kg'``.

    Returns:
        float: Equivalent production quantity expressed in kilograms.
    """
    if raw_value is None or (isinstance(raw_value, float) and pd.isna(raw_value)):
        return UNKNOWN_PRODUCTION_KILOS
    normalized_text = str(raw_value).lower()
    match = NUMERIC_PATTERN.search(normalized_text)
    if not match:
        return UNKNOWN_PRODUCTION_KILOS
    amount = float(match.group(1).replace(",", "."))
    if "ton" in normalized_text or re.search(r"\bt\b", normalized_text):
        return amount * TONS_TO_KILOS_FACTOR
    return amount
