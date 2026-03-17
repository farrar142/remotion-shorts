# ===== TTS GPU Server =====
FROM nvidia/cuda:12.4.1-runtime-ubuntu22.04 AS tts-server

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1

# Ubuntu 22.04에는 Python 3.12가 없으므로 deadsnakes PPA 추가
RUN apt-get update && apt-get install -y --no-install-recommends \
    software-properties-common \
    && add-apt-repository -y ppa:deadsnakes/ppa \
    && apt-get update && apt-get install -y --no-install-recommends \
    python3.12 python3.12-venv python3.12-dev \
    git curl libsndfile1 ffmpeg \
    && rm -rf /var/lib/apt/lists/*

RUN update-alternatives --install /usr/bin/python3 python3 /usr/bin/python3.12 1 \
    && update-alternatives --install /usr/bin/python python /usr/bin/python3.12 1

RUN python -m ensurepip --upgrade && python -m pip install --upgrade pip setuptools wheel

# Install Qwen3-TTS and dependencies
RUN pip install --no-cache-dir \
    qwen-tts \
    fastapi \
    uvicorn[standard] \
    soundfile \
    torch \
    --extra-index-url https://download.pytorch.org/whl/cu124

# Optional: Flash Attention 2 for reduced memory usage
RUN MAX_JOBS=4 pip install --no-cache-dir flash-attn --no-build-isolation || true

WORKDIR /app
COPY tts_server.py /app/tts_server.py

EXPOSE 9100

CMD ["python", "tts_server.py"]


# ===== MCP Bridge Server =====
FROM python:3.12-slim AS mcp-server

ENV PYTHONUNBUFFERED=1

RUN pip install --no-cache-dir \
    "mcp[cli]" \
    httpx \
    pydantic \
    uvicorn \
    starlette

WORKDIR /app
COPY mcp_server.py /app/mcp_server.py

EXPOSE 9101

CMD ["python", "/app/mcp_server.py"]
