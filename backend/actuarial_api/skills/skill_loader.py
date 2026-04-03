from actuarial_api.skills.registry import SkillRegistry
from actuarial_api.skills.skill_schema import SkillFile, SkillResolution


def bootstrap_default_skills(registry: SkillRegistry) -> None:
    """Registers default skill(s) for reserving flow."""
    default = SkillFile(
        skillId="reserving-default",
        version="v1",
        targetAgent="reserving_agent",
        routingRules={"workflow": "reserving"},
        toolPolicy={"allowNarrative": True, "allowNumericOverride": False},
        outputPolicy={"includeDiagnostics": True, "includeMethodSummary": True},
        promptTemplates={
            "narrative": (
                "Explain the deterministic reserving result succinctly. "
                "Do not invent numbers not present in the payload."
            )
        },
        safetyRules={"disallowNumericMutation": True},
    )
    registry.register(default)


def resolve_skill(
    registry: SkillRegistry,
    skill_id: str | None,
    skill_version: str | None,
) -> SkillResolution | None:
    return registry.resolve(skill_id, skill_version)

