from actuarial_api.models.contracts import ReservingRunRequest
from actuarial_api.services.orchestrator import run_reserving_orchestration
from actuarial_api.skills.registry import SkillRegistry
from actuarial_api.skills.skill_loader import bootstrap_default_skills


def test_orchestrator_returns_deterministic_payload() -> None:
    registry = SkillRegistry()
    bootstrap_default_skills(registry)
    request = ReservingRunRequest(
        runId="run_1",
        ownerTokenIdentifier="user_1",
        dataset={
            "datasetId": "dataset_1",
            "name": "triangle",
            "checksum": "abc",
            "payload": [[100, 150, 170], [80, 120], [75]],
        },
        method="chain_ladder",
        assumptions={},
        skillId="reserving-default",
        skillVersion="v1",
    )
    response = run_reserving_orchestration(request, registry)
    assert response.ibnr >= 0
    assert len(response.ultimate_losses) == 3
    assert response.validation.status == "passed"
    assert response.policy_hash is not None

