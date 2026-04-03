FROM python:3.12-slim

WORKDIR /app

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
COPY pyproject.toml .
RUN uv sync --no-dev

COPY actuarial_api ./actuarial_api

EXPOSE 8000

CMD ["uv", "run", "uvicorn", "actuarial_api.main:app", "--host", "0.0.0.0", "--port", "8000"]

