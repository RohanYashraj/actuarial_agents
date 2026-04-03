from __future__ import annotations

from typing import Iterable

from actuarial_api.agents.base import AgentPlugin


class AgentRegistry:
    def __init__(self) -> None:
        self._plugins: dict[str, AgentPlugin] = {}

    def register(self, plugin: AgentPlugin) -> None:
        self._plugins[plugin.manifest.agent_id] = plugin

    def remove(self, agent_id: str) -> None:
        self._plugins.pop(agent_id, None)

    def get(self, agent_id: str) -> AgentPlugin | None:
        return self._plugins.get(agent_id)

    def list_active(self) -> Iterable[AgentPlugin]:
        return self._plugins.values()

