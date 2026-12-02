"""Helpers for converting Pandas DataFrames into JSON-safe structures."""
import math
import numpy as np
import pandas as pd
from app.utils.constants import DEFAULT_DECIMAL_PLACES, PERCENTAGE_SCALE, ZERO_AMOUNT


def sanitize_scalar(scalar_value):
    """Convert NumPy and Pandas scalar values into native JSON-serializable types.

    Args:
        scalar_value (Any): Scalar value extracted from a DataFrame cell.

    Returns:
        Any: Native Python primitive or None for missing values.
    """
    if isinstance(scalar_value, np.integer):
        return int(scalar_value)
    if isinstance(scalar_value, (np.floating, float)):
        is_invalid = math.isnan(scalar_value) or math.isinf(scalar_value)
        return ZERO_AMOUNT if is_invalid else round(float(scalar_value), DEFAULT_DECIMAL_PLACES)
    if isinstance(scalar_value, np.bool_):
        return bool(scalar_value)
    if isinstance(scalar_value, pd.Timestamp):
        return scalar_value.isoformat()
    if scalar_value is None or (not isinstance(scalar_value, (str, list, dict)) and pd.isna(scalar_value)):
        return None
    return scalar_value


def to_records(records_dataframe):
    """Convert a DataFrame into a list of JSON-safe dictionaries.

    Args:
        records_dataframe (pd.DataFrame | None): Input DataFrame to serialize.

    Returns:
        list[dict]: List of sanitized row dictionaries.
    """
    if records_dataframe is None or records_dataframe.empty:
        return []
    return [
        {key: sanitize_scalar(cell_value) for key, cell_value in row.items()}
        for row in records_dataframe.to_dict(orient="records")
    ]


def to_number(numeric_value):
    """Convert a scalar into a JSON-safe numeric value defaulting to zero.

    Args:
        numeric_value (Any): Raw numeric value or NaN.

    Returns:
        int | float: Sanitized numeric value.
    """
    return sanitize_scalar(numeric_value) or 0


def compute_percentage(part, total, decimals=DEFAULT_DECIMAL_PLACES):
    """Calculate a safe percentage rounded to the requested decimal places.

    Args:
        part (float | int): Numerator value.
        total (float | int): Denominator value.
        decimals (int): Decimal precision for rounding.

    Returns:
        float: Percentage value between 0.0 and 100.0 (or 0.0 when total is zero).
    """
    if not total:
        return 0.0
    return round(float(part) / float(total) * PERCENTAGE_SCALE, decimals)


def apply_optional_top(sorted_dataframe, filters):
    """Keep only the first ``filters.top`` rows when a top limit was requested.

    Args:
        sorted_dataframe (pd.DataFrame): Sorted result DataFrame.
        filters (Any): Query schema exposing an optional ``top`` attribute.

    Returns:
        pd.DataFrame: The limited DataFrame, or the original DataFrame without a limit.
    """
    top_limit = getattr(filters, "top", None)
    return sorted_dataframe.head(top_limit) if top_limit is not None else sorted_dataframe


def coerce_numeric_columns(source_dataframe, column_names):
    """Coerce specified DataFrame columns to float to normalize SQL Decimal types.

    Args:
        source_dataframe (pd.DataFrame): Input DataFrame to coerce.
        column_names (Iterable[str]): Column names to convert to float.

    Returns:
        pd.DataFrame: Updated DataFrame with numeric float columns.
    """
    for column_name in column_names:
        source_dataframe[column_name] = (
            pd.to_numeric(source_dataframe[column_name], errors="coerce").fillna(0.0).astype(float)
        )
    return source_dataframe
