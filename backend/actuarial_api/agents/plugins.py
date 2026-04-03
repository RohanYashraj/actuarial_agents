from __future__ import annotations

from typing import Any

from actuarial_api.agents.base import AgentPlugin
from actuarial_api.agents.capability_manifest import CapabilityManifest
from actuarial_api.workflows.state import WorkflowState


class ValidationAgentPlugin(AgentPlugin):
    manifest = CapabilityManifest(
        agent_id="validation_agent",
        agent_type="validation",
        version="v1",
        capabilities=["triangle_validation"],
        required_tools=["triangle_validation"],
    )

    def execute(self, state: WorkflowState, context: dict[str, Any]) -> WorkflowState:
        return state


class ReservingAgentPlugin(AgentPlugin):
    manifest = CapabilityManifest(
        agent_id="reserving_agent",
        agent_type="reserving",
        version="v1",
        capabilities=["chain_ladder"],
        required_tools=["chain_ladder"],
    )

    def execute(self, state: WorkflowState, context: dict[str, Any]) -> WorkflowState:
        return state


class ReportingAgentPlugin(AgentPlugin):
    manifest = CapabilityManifest(
        agent_id="reporting_agent",
        agent_type="reporting",
        version="v1",
        capabilities=["narrative_generation"],
        required_tools=["gemini_narrative"],
    )

    def execute(self, state: WorkflowState, context: dict[str, Any]) -> WorkflowState:
        return state

