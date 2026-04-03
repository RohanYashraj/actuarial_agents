from fastapi import FastAPI

from actuarial_api.agents.plugins import ReportingAgentPlugin, ReservingAgentPlugin, ValidationAgentPlugin
from actuarial_api.agents.registry import AgentRegistry
from actuarial_api.config import settings
from actuarial_api.routers.reserving import router as reserving_router
from actuarial_api.skills.registry import SkillRegistry
from actuarial_api.skills.skill_loader import bootstrap_default_skills

app = FastAPI(title="Actuarial API", version=settings.api_version)
agent_registry = AgentRegistry()
skill_registry = SkillRegistry()


@app.on_event("startup")
def startup() -> None:
    bootstrap_default_skills(skill_registry)
    agent_registry.register(ValidationAgentPlugin())
    agent_registry.register(ReservingAgentPlugin())
    agent_registry.register(ReportingAgentPlugin())


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/version")
def version() -> dict[str, str]:
    return {"apiVersion": settings.api_version, "workflowVersion": settings.workflow_version}


app.include_router(reserving_router)

