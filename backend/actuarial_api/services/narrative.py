from __future__ import annotations

from typing import Any

from actuarial_api.config import settings


def generate_narrative(payload: dict[str, Any], prompt_template: str | None = None) -> str:
    """
    Narrative generation is intentionally non-numeric and safe.
    This scaffold returns deterministic text unless Gemini integration is wired.
    """
    method = payload.get("diagnostics", {}).get("method", "chain_ladder")
    ibnr = payload.get("ibnr", 0)
    template = prompt_template or "Deterministic reserving run completed with method={method} and ibnr={ibnr}."
    return template.format(method=method, ibnr=ibnr, model=settings.gemini_model)

