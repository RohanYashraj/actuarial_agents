from __future__ import annotations

from typing import Any

from actuarial_api.services.actuarial.chain_ladder import run_chain_ladder
from actuarial_api.services.actuarial.triangle_validation import validate_triangle
from actuarial_api.services.narrative import generate_narrative


def ingest_node(state: dict[str, Any]) -> dict[str, Any]:
    state.setdefault("audit", {})["ingest"] = "ok"
    return state


def validation_node(state: dict[str, Any]) -> dict[str, Any]:
    triangle = state["dataset"]["payload"]
    state["validation"] = validate_triangle(triangle)
    return state


def reserving_node(state: dict[str, Any]) -> dict[str, Any]:
    triangle = state["dataset"]["payload"]
    state["modelOutput"] = run_chain_ladder(triangle)
    return state


def narrative_node(state: dict[str, Any]) -> dict[str, Any]:
    policy = state.get("activeSkillSet", {}).get("outputPolicy", {})
    if policy.get("disableNarrative"):
        state["narrative"] = None
    else:
        template = state.get("activeSkillSet", {}).get("promptTemplates", {}).get("narrative")
        state["narrative"] = generate_narrative(state["modelOutput"], template)
    return state


def persist_node(state: dict[str, Any]) -> dict[str, Any]:
    state.setdefault("audit", {})["persist"] = "pending_convex_persist"
    return state

