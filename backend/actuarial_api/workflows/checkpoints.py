from __future__ import annotations

from typing import Any


class InMemoryCheckpointer:
    """Simple checkpoint store for MVP/local development."""

    def __init__(self) -> None:
        self._store: dict[str, dict[str, Any]] = {}

    def save(self, run_id: str, state: dict[str, Any]) -> None:
        self._store[run_id] = state

    def load(self, run_id: str) -> dict[str, Any] | None:
        return self._store.get(run_id)

