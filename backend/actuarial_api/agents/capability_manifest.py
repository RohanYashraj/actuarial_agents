from pydantic import BaseModel


class CapabilityManifest(BaseModel):
    agent_id: str
    agent_type: str
    version: str
    capabilities: list[str]
    required_tools: list[str]

