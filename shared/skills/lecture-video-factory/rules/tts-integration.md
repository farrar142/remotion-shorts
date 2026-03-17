# TTS Integration — Qwen3-TTS 연동 가이드

## 아키텍처

```
Copilot Agent
    │
    ├── MCP Tool (tts_custom_voice) ─→ Docker MCP Bridge ─→ Qwen3-TTS GPU Server
    │                                                          (localhost:9100)
    └── generate-audio.mjs ──────────→ HTTP POST ─────────→ Qwen3-TTS GPU Server
```

두 가지 방식으로 TTS를 사용할 수 있습니다:
1. **MCP 도구**: Copilot Chat에서 직접 `tts_custom_voice` 도구 호출
2. **스크립트**: `generate-audio.mjs`로 일괄 생성

## Docker 서버 시작

```bash
cd d:\server\playground\remotion\qwen3-tts
docker compose up -d
```

- `qwen3-tts` 서비스: GPU 추론 서버 (포트 9100)
- `mcp-bridge` 서비스: MCP ↔ HTTP 브릿지

헬스체크:
```bash
curl http://localhost:9100/health
# {"status": "ok"}
```

## API 엔드포인트

### POST /custom_voice (주로 사용)

```json
{
  "text": "안녕하세요, 이 강의에서는 ROS2에 대해 알아봅니다.",
  "language": "Korean",
  "speaker": "Sohee",
  "instruct": "차분하고 명확한 강의 톤으로 말하세요"
}
```

응답:
```json
{
  "audio_base64": "<base64 WAV>",
  "sample_rate": 24000
}
```

### POST /voice_design (커스텀 음성)

```json
{
  "text": "텍스트",
  "language": "Korean",
  "instruct": "따뜻하고 부드러운 30대 여성 목소리"
}
```

### POST /voice_clone (음성 복제)

```json
{
  "text": "텍스트",
  "language": "Auto",
  "ref_audio_base64": "<base64>",
  "ref_text": "참조 오디오의 텍스트"
}
```

## generate-audio.mjs 스크립트 사용

### 기본 사용

```bash
cd <프로젝트폴더>
node scripts/generate-audio.mjs src/data/lecture.json
```

### 옵션

| 옵션 | 기본값 | 설명 |
|------|--------|------|
| `--output-dir` | `./public/audio` | WAV 파일 출력 폴더 |
| `--tts-url` | `http://localhost:9100` | TTS 서버 주소 |

### 동작 방식

1. `lecture.json` 로드
2. 각 슬라이드의 `narration`을 TTS API로 전송
3. 반환된 base64 WAV를 디코딩하여 `public/audio/<slide-id>.wav`로 저장
4. `lecture.json`의 `audioFile`과 `durationSec`을 실제 오디오 길이로 업데이트
5. 실패 시 해당 슬라이드는 원래 `durationSec` 유지

### Fallback (TTS 서버 없을 때)

```bash
node scripts/generate-silence.mjs src/data/lecture.json
```

## MCP 도구로 개별 생성

Copilot Chat에서 MCP 도구를 직접 사용할 수도 있습니다:

```
@qwen3-tts tts_custom_voice로 "안녕하세요" 를 Sohee 스피커로 생성해줘
```

생성된 파일은 Docker 컨테이너의 `/outputs/`에 저장됩니다.

## 트러블슈팅

### TTS 서버 연결 안됨
- `docker compose ps`로 컨테이너 상태 확인
- GPU 드라이버 확인: `nvidia-smi`
- 포트 확인: `curl http://localhost:9100/health`

### 오디오 품질 문제
- `instruct` 파라미터로 톤 조절: "천천히, 명확하게 말하세요"
- 긴 문장은 여러 문장으로 나누기
- 특수문자/이모지 제거
