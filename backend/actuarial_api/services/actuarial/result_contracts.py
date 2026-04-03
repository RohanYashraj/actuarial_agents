from pydantic import BaseModel


class ChainLadderResult(BaseModel):
    ibnr: float
    ultimateLosses: list[float]
    diagnostics: dict

