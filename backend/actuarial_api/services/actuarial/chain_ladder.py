from __future__ import annotations

from typing import Any


def run_chain_ladder(triangle: Any) -> dict[str, Any]:
    """
    Deterministic placeholder chain ladder implementation for MVP scaffolding.
    Replace with production actuarial implementation while preserving signature.
    """
    rows = triangle if isinstance(triangle, list) else []
    latest_by_origin: list[float] = []
    for row in rows:
        if not isinstance(row, list):
            continue
        numeric = [float(v) for v in row if isinstance(v, (int, float))]
        if not numeric:
            continue
        latest_by_origin.append(numeric[-1])

    # Conservative deterministic uplift factor for scaffold behavior.
    projected_ultimate = [round(v * 1.08, 6) for v in latest_by_origin]
    ibnr = round(sum(projected_ultimate) - sum(latest_by_origin), 6)
    diagnostics = {
        "method": "chain_ladder_stub_v1",
        "originCount": len(latest_by_origin),
        "upliftFactor": 1.08,
    }
    return {"ibnr": ibnr, "ultimateLosses": projected_ultimate, "diagnostics": diagnostics}

