from __future__ import annotations

import hashlib
import json
from typing import Any

from actuarial_api.config import settings
from actuarial_api.models.contracts import ReservingRunRequest, ReservingRunResponse, ValidationResult
from actuarial_api.skills.skill_loader import resolve_skill
from actuarial_api.skills.registry import SkillRegistry
from actuarial_api.workflows.graph_builder import run_reserving_graph


def _checksum(data: Any) -> str:
    encoded = json.dumps(data, sort_keys=True, default=str).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def run_reserving_orchestration(
    request: ReservingRunRequest,
    skill_registry: SkillRegistry,
) -> ReservingRunResponse:
    resolved_skill = resolve_skill(skill_registry, request.skill_id, request.skill_version)
    skill_payload = resolved_skill.payload.model_dump(by_alias=True) if resolved_skill else {}

    initial_state: dict[str, Any] = {
        "runId": request.run_id,
        "datasetId": request.dataset.dataset_id,
        "dataset": request.dataset.model_dump(by_alias=True),
        "requestedWorkflow": "reserving",
        "activeSkillSet": skill_payload,
        "resolvedAgents": ["validation_agent", "reserving_agent", "reporting_agent"],
        "audit": {
          "ownerTokenIdentifier": request.owner_token_identifier,
          "skillId": request.skill_id,
          "skillVersion": request.skill_version,
        },
    }

    final_state = run_reserving_graph(initial_state)
    validation = final_state.get("validation", {})
    model_output = final_state.get("modelOutput", {})

    response = ReservingRunResponse(
        ibnr=float(model_output.get("ibnr", 0.0)),
        ultimateLosses=[float(v) for v in model_output.get("ultimateLosses", [])],
        diagnostics=model_output.get("diagnostics", {}),
        validation=ValidationResult(
            status=validation.get("status", "failed"),
            diagnostics=validation.get("diagnostics", {}),
            rulesVersion=validation.get("rulesVersion", "triangle_rules_v1"),
        ),
        narrative=final_state.get("narrative"),
        toolVersion=settings.tool_version,
        inputChecksum=_checksum(request.dataset.payload),
        outputChecksum=_checksum(model_output),
        workflowVersion=settings.workflow_version,
        policyHash=resolved_skill.policy_hash if resolved_skill else None,
        agentId="reserving_agent",
        agentVersion="v1",
        capabilitySetHash=_checksum(["triangle_validation", "chain_ladder", "narrative_generation"]),
        externalRequestId=request.run_id,
    )
    return response

