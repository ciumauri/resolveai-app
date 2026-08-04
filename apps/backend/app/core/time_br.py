"""Janelas de calendário no fuso operacional (America/Sao_Paulo)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

TZ_BR = ZoneInfo("America/Sao_Paulo")


def month_bounds(
    year: int | None = None,
    month: int | None = None,
) -> tuple[datetime, datetime, int, int]:
    """
    Retorna (start_utc, end_utc_exclusive, year, month) para o mês calendário em BR.
    Sem year/month → mês corrente em America/Sao_Paulo.
    """
    now = datetime.now(TZ_BR)
    y = year if year is not None else now.year
    m = month if month is not None else now.month
    if m < 1 or m > 12:
        raise ValueError("month must be 1..12")
    if y < 2000 or y > 2100:
        raise ValueError("year out of range")

    start_local = datetime(y, m, 1, 0, 0, 0, tzinfo=TZ_BR)
    if m == 12:
        end_local = datetime(y + 1, 1, 1, 0, 0, 0, tzinfo=TZ_BR)
    else:
        end_local = datetime(y, m + 1, 1, 0, 0, 0, tzinfo=TZ_BR)

    start_utc = start_local.astimezone(timezone.utc)
    end_utc = end_local.astimezone(timezone.utc)
    return start_utc, end_utc, y, m
