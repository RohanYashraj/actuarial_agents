from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, status

from actuarial_api.config import settings
from actuarial_api.models.contracts import ReservingRunRequest, ReservingRunResponse
from actuarial_api.services.orchestrator import run_reserving_orchestration
from actuarial_api.skills.registry import SkillRegistry

router = APIRouter(prefix="/api/v1/reserving", tags=["reserving"])


def _authorize_service_call(x_service_secret: str = Header(...)) -> None:
    if x_service_secret != settings.service_shared_secret:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid service secret")


def _get_skill_registry() -> SkillRegistry:
    # Set by app startup hook in main.py
    from actuarial_api.main import skill_registry

    return skill_registry


@router.post("/run", response_model=ReservingRunResponse)
def run_reserving(
    request: ReservingRunRequest,
    _: None = Depends(_authorize_service_call),
    registry: SkillRegistry = Depends(_get_skill_registry),
) -> ReservingRunResponse:
    return run_reserving_orchestration(request, registry)

