from __future__ import annotations

from typing import Any


def validate_triangle(triangle: Any) -> dict[str, Any]:
    diagnostics: dict[str, Any] = {"issues": []}
    rows = triangle if isinstance(triangle, list) else None
    if rows is None or not rows:
        diagnostics["issues"].append("Triangle payload is empty or invalid")
        return {"status": "failed", "diagnostics": diagnostics, "rulesVersion": "triangle_rules_v1"}

    max_len = max(len(r) for r in rows if isinstance(r, list))
    for idx, row in enumerate(rows):
        if not isinstance(row, list):
            diagnostics["issues"].append(f"Row {idx} is not an array")
            continue
        if len(row) > max_len:
            diagnostics["issues"].append(f"Row {idx} exceeds expected shape")
        for j, value in enumerate(row):
            if value is None:
                diagnostics["issues"].append(f"Missing value at ({idx},{j})")
            elif not isinstance(value, (int, float)):
                diagnostics["issues"].append(f"Non-numeric value at ({idx},{j})")
            elif value < 0:
                diagnostics["issues"].append(f"Negative value at ({idx},{j})")

    status = "failed" if diagnostics["issues"] else "passed"
    diagnostics["rowCount"] = len(rows)
    diagnostics["maxColumns"] = max_len
    return {"status": status, "diagnostics": diagnostics, "rulesVersion": "triangle_rules_v1"}

