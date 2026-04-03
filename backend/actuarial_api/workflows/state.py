from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class WorkflowState(BaseModel):
    run_id: str = Field(alias="runId")
    dataset_id: str = Field(alias="datasetId")
    requested_workflow: str = Field(default="reserving", alias="requestedWorkflow")
    active_skill_set: dict[str, Any] = Field(default_factory=dict, alias="activeSkillSet")
    resolved_agents: list[str] = Field(default_factory=list, alias="resolvedAgents")
    validation: dict[str, Any] = Field(default_factory=dict)
    model_output: dict[str, Any] = Field(default_factory=dict, alias="modelOutput")
    narrative: str | None = None
    audit: dict[str, Any] = Field(default_factory=dict)

