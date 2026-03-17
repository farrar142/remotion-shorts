# Qwen3-TTS MCP Server (Docker + GPU)

[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS)를 Docker MCP Gateway를 통해 실행하는 구성입니다.

## 아키텍처

```
VS Code (MCP Client)
    │
    ▼
Docker MCP Gateway (stdio)
    │
    ▼
MCP Bridge Server (경량 컨테이너, GPU 불필요)
    │  HTTP
    ▼
Qwen3-TTS API Server (GPU 컨테이너, NVIDIA CUDA)
```

## 사전 요구사항

- Docker Desktop 4.59+ (MCP Toolkit 활성화)
- NVIDIA GPU + [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html)
- `docker mcp` CLI 플러그인

## 빠른 시작

### 1. TTS 서버 빌드 및 실행 (GPU)

```bash
cd qwen3-tts
docker compose up -d --build
```

첫 실행 시 HuggingFace에서 모델을 다운로드하므로 시간이 걸립니다.
`hf_cache` 볼륨에 캐시되어 이후 재시작은 빠릅니다.

상태 확인:
```bash
# 로그 확인
docker compose logs -f qwen3-tts

# 헬스 체크
curl http://localhost:9100/health
```

### 2. MCP Bridge 이미지 빌드

```bash
docker compose build mcp-bridge
```

### 3. VS Code에서 사용

`.vscode/mcp.json`에 이미 설정이 추가되어 있습니다.
VS Code를 재시작하면 `qwen3-tts` MCP 서버가 자동 연결됩니다.

**또는** Docker MCP Gateway로 직접 연결:
```bash
docker mcp gateway run --servers docker://qwen3-tts-mcp:latest
```

### 대체 방법: docker mcp gateway 없이 직접 실행

docker mcp gateway를 사용하지 않고 직접 MCP 서버를 실행할 수도 있습니다:

`.vscode/mcp.json`:
```json
{
    "servers": {
        "qwen3-tts": {
            "command": "docker",
            "args": [
                "compose", "-f", "${workspaceFolder}/qwen3-tts/docker-compose.yml",
                "exec", "mcp-bridge",
                "python", "/app/mcp_server.py"
            ]
        }
    }
}
```

## 사용 가능한 MCP 도구

| 도구 | 설명 |
|------|------|
| `tts_custom_voice` | 사전 정의된 음성으로 텍스트를 음성으로 변환 |
| `tts_voice_design` | 자연어 설명으로 원하는 음성을 디자인하여 합성 |
| `tts_voice_clone` | 참조 오디오를 기반으로 음성 복제 후 합성 |
| `tts_info` | 로드된 모델, 사용 가능한 화자/언어 정보 조회 |

## 모델 구성

`docker-compose.yml`에서 환경변수로 모델을 선택합니다:

| 환경변수 | 기본값 | 설명 |
|---------|--------|------|
| `QWEN_TTS_CUSTOM_MODEL` | `Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice` | CustomVoice 모델 |
| `QWEN_TTS_DESIGN_MODEL` | (비활성) | VoiceDesign 모델 (1.7B만 제공) |
| `QWEN_TTS_BASE_MODEL` | (비활성) | Base/VoiceClone 모델 |
| `QWEN_TTS_DEVICE` | `cuda:0` | GPU 디바이스 |

### 1.7B 모델 사용 (더 높은 품질, VRAM ~8GB 필요)

`docker-compose.yml`에서:
```yaml
environment:
  - QWEN_TTS_CUSTOM_MODEL=Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice
  - QWEN_TTS_DESIGN_MODEL=Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign
  - QWEN_TTS_BASE_MODEL=Qwen/Qwen3-TTS-12Hz-1.7B-Base
```

## 지원 화자

| 화자 | 설명 | 기본 언어 |
|------|------|-----------|
| Vivian | 밝고 약간 날카로운 젊은 여성 | 중국어 |
| Serena | 따뜻하고 부드러운 젊은 여성 | 중국어 |
| Uncle_Fu | 낮고 부드러운 성숙한 남성 | 중국어 |
| Dylan | 청량한 베이징 남성 | 중국어 (북경) |
| Eric | 활기찬 청두 남성 | 중국어 (사천) |
| Ryan | 역동적인 남성 | 영어 |
| Aiden | 밝은 미국 남성 | 영어 |
| Ono_Anna | 경쾌한 일본 여성 | 일본어 |
| Sohee | 따뜻한 한국 여성 | 한국어 |

## 문제 해결

### GPU를 인식하지 못하는 경우
```bash
# NVIDIA Container Toolkit 확인
nvidia-smi
docker run --rm --gpus all nvidia/cuda:12.4.1-runtime-ubuntu22.04 nvidia-smi
```

### 모델 다운로드가 느린 경우
HuggingFace 미러를 사용하세요:
```yaml
environment:
  - HF_ENDPOINT=https://hf-mirror.com
```

### 메모리 부족 (OOM)
0.6B 모델 사용을 권장합니다:
```yaml
- QWEN_TTS_CUSTOM_MODEL=Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice
```
