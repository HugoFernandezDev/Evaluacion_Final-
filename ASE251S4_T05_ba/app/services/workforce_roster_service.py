"""Workforce role distribution and cross-database worker ranking analytics."""
from app.repositories.mongodb.master_repository import master_repository
from app.services.workforce_labor_service import load_labor_assignments
from app.utils.constants import DEFAULT_MISSING_LABEL, DEFAULT_TOP_LIMIT, MISSING_USER_LABEL
from app.utils.dataframe import compute_percentage, to_records


def _format_worker_ranking(merged_worker_dataframe, role_filter):
    """Fill missing user data, apply the role filter, and sort by labor cost.

    Args:
        merged_worker_dataframe (pd.DataFrame): Worker costs merged with MongoDB users.
        role_filter (str | None): Optional role, compared case-insensitively.

    Returns:
        pd.DataFrame: Worker rows sorted by labor cost, highest first.
    """
    merged_worker_dataframe["nombre_completo"] = merged_worker_dataframe["nombre_completo"].fillna(
        MISSING_USER_LABEL
    )
    merged_worker_dataframe["rol"] = merged_worker_dataframe["rol"].fillna(DEFAULT_MISSING_LABEL)
    if role_filter:
        merged_worker_dataframe = merged_worker_dataframe[
            merged_worker_dataframe["rol"].str.upper() == role_filter.strip().upper()
        ]
    return merged_worker_dataframe.rename(columns={"nombre_completo": "trabajador"}).sort_values(
        "costo_mano_obra", ascending=False
    )


class WorkforceRosterService:
    """Computes workforce role shares and worker cost rankings across SQL and MongoDB."""

    def get_by_role(self, filters=None):
        """Group users by organizational role with percentage shares.

        Args:
            filters (WorkforceRoleQuery | None): Optional active-status boolean filter.

        Returns:
            list[dict]: Role headcount and percentage share rows.
        """
        users_dataframe = master_repository.fetch_users()
        active_filter = getattr(filters, "active", None)
        expected_state = True if active_filter is None else bool(active_filter)
        filtered_users = users_dataframe[users_dataframe["estado"] == expected_state]
        if filtered_users.empty:
            return []
        grouped_roles = (
            filtered_users.groupby("rol", as_index=False)
            .agg(total=("id", "count"))
            .sort_values("total", ascending=False)
        )
        total_users = grouped_roles["total"].sum()
        grouped_roles["porcentaje"] = [
            compute_percentage(role_count, total_users) for role_count in grouped_roles["total"]
        ]
        return to_records(grouped_roles)

    def get_worker_ranking(self, filters=None):
        """Cross SQL Server assignment details with MongoDB users to rank workers.

        Args:
            filters (WorkerRankingQuery | None): Optional top, date, activity, and role filters.

        Returns:
            list[dict]: Top workers ordered by accumulated labor cost.
        """
        top_limit = getattr(filters, "top", DEFAULT_TOP_LIMIT)
        assignments_dataframe = load_labor_assignments(filters)
        assigned_workers = assignments_dataframe[assignments_dataframe["id_usuario"].notna()]
        if assigned_workers.empty:
            return []
        worker_totals = assigned_workers.groupby("id_usuario", as_index=False).agg(
            asignaciones=("id_asignacion_detalle", "count"),
            costo_mano_obra=("costo_mano_obra", "sum"),
        )
        users_dataframe = master_repository.fetch_users()[["id", "nombre_completo", "rol", "correo"]]
        merged_workers = worker_totals.merge(
            users_dataframe, how="left", left_on="id_usuario", right_on="id"
        ).drop(columns=["id"])
        ranked_workers = _format_worker_ranking(merged_workers, getattr(filters, "role", None))
        return to_records(ranked_workers.head(top_limit))


workforce_roster_service = WorkforceRosterService()
