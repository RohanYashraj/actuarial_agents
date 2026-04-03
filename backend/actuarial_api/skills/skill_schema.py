from typing import Any

from pydantic import BaseModel, Field


class SkillFile(BaseModel):
    skill_id: str = Field(alias="skillId")
    version: str
    target_agent: str = Field(alias="targetAgent")
    routing_rules: dict[str, Any] = Field(default_factory=dict, alias="routingRules")
    tool_policy: dict[str, Any] = Field(default_factory=dict, alias="toolPolicy")
    output_policy: dict[str, Any] = Field(default_factory=dict, alias="outputPolicy")
    prompt_templates: dict[str, str] = Field(default_factory=dict, alias="promptTemplates")
    safety_rules: dict[str, Any] = Field(default_factory=dict, alias="safetyRules")


class SkillResolution(BaseModel):
    skill_id: str
    version: str
    policy_hash: str
    payload: SkillFile

