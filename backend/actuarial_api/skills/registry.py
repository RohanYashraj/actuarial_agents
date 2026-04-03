from __future__ import annotations

import hashlib
import json

from actuarial_api.skills.skill_schema import SkillFile, SkillResolution


class SkillRegistry:
    """In-memory skill registry for local/dev runtime."""

    def __init__(self) -> None:
        self._skills: dict[tuple[str, str], SkillFile] = {}

    def register(self, skill: SkillFile) -> None:
        self._skills[(skill.skill_id, skill.version)] = skill

    def resolve(self, skill_id: str | None, version: str | None) -> SkillResolution | None:
        if not skill_id or not version:
            return None
        skill = self._skills.get((skill_id, version))
        if not skill:
            return None
        raw = json.dumps(skill.model_dump(by_alias=True), sort_keys=True).encode("utf-8")
        return SkillResolution(
            skill_id=skill.skill_id,
            version=skill.version,
            policy_hash=hashlib.sha256(raw).hexdigest(),
            payload=skill,
        )

