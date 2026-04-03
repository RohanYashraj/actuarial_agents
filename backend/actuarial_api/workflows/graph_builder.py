from __future__ import annotations

from typing import Any

from actuarial_api.workflows.nodes import (
    ingest_node,
    narrative_node,
    persist_node,
    reserving_node,
    validation_node,
)

try:
    from langgraph.graph import END, START, StateGraph
except Exception:  # pragma: no cover - fallback when langgraph isn't installed yet
    StateGraph = None
    START = "START"
    END = "END"


def build_reserving_graph():
    if StateGraph is None:
        return None

    graph = StateGraph(dict)
    graph.add_node("ingestNode", ingest_node)
    graph.add_node("validationNode", validation_node)
    graph.add_node("reservingNode", reserving_node)
    graph.add_node("narrativeNode", narrative_node)
    graph.add_node("persistNode", persist_node)

    graph.add_edge(START, "ingestNode")
    graph.add_edge("ingestNode", "validationNode")
    graph.add_conditional_edges(
        "validationNode",
        lambda state: "reservingNode" if state.get("validation", {}).get("status") == "passed" else "persistNode",
        {
            "reservingNode": "reservingNode",
            "persistNode": "persistNode",
        },
    )
    graph.add_edge("reservingNode", "narrativeNode")
    graph.add_edge("narrativeNode", "persistNode")
    graph.add_edge("persistNode", END)
    return graph.compile()


def run_reserving_graph(state: dict[str, Any]) -> dict[str, Any]:
    app = build_reserving_graph()
    if app is None:
        # Deterministic fallback path.
        state = ingest_node(state)
        state = validation_node(state)
        if state.get("validation", {}).get("status") == "passed":
            state = reserving_node(state)
            state = narrative_node(state)
        state = persist_node(state)
        return state
    return app.invoke(state)

