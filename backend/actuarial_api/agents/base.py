from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

from actuarial_api.agents.capability_manifest import CapabilityManifest
from actuarial_api.workflows.state import WorkflowState


class AgentPlugin(ABC):
    manifest: CapabilityManifest

    @abstractmethod
    def execute(self, state: WorkflowState, context: dict[str, Any]) -> WorkflowState:
        raise NotImplementedError

