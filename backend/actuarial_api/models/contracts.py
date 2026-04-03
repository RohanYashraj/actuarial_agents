from typing import Any, Literal

from pydantic import BaseModel, Field


class DatasetPayload(BaseModel):
    dataset_id: str = Field(alias="datasetId")
    name: str
    checksum: str
    payload: Any


class ValidationResult(BaseModel):
    status: Literal["passed", "failed"]
    diagnostics: dict[str, Any]
    rules_version: str = Field(alias="rulesVersion")


class ReservingRunRequest(BaseModel):
    run_id: str = Field(alias="runId")
    owner_token_identifier: str = Field(alias="ownerTokenIdentifier")
    dataset: DatasetPayload
    method: str = "chain_ladder"
    assumptions: dict[str, Any] = {}
    skill_id: str | None = Field(default=None, alias="skillId")
    skill_version: str | None = Field(default=None, alias="skillVersion")


class ReservingRunResponse(BaseModel):
    ibnr: float
    ultimate_losses: list[float] = Field(alias="ultimateLosses")
    diagnostics: dict[str, Any]
    validation: ValidationResult
    narrative: str | None = None
    tool_version: str = Field(alias="toolVersion")
    input_checksum: str = Field(alias="inputChecksum")
    output_checksum: str = Field(alias="outputChecksum")
    workflow_version: str = Field(alias="workflowVersion")
    policy_hash: str | None = Field(default=None, alias="policyHash")
    agent_id: str | None = Field(default=None, alias="agentId")
    agent_version: str | None = Field(default=None, alias="agentVersion")
    capability_set_hash: str | None = Field(default=None, alias="capabilitySetHash")
    external_request_id: str | None = Field(default=None, alias="externalRequestId")

