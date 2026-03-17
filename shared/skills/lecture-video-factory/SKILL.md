---
name: lecture-video-factory
description: |
  강의 영상 자동 생성 파이프라인.
  주제를 받아 → 강의 데이터(JSON) 생성 → Remotion 프로젝트 생성 → TTS 오디오 생성 → 영상 렌더링까지 자동 수행합니다.
  Qwen3-TTS + Remotion + shared 컴포넌트를 활용합니다.
metadata:
  tags: lecture, video, tts, remotion, pipeline, automation
---

# Lecture Video Factory

강의 영상 제작 요청이 들어오면 이 스킬을 사용하여 전체 파이프라인을 실행합니다.

## 언제 사용하는가

- 사용자가 **강의 영상을 만들어달라**고 요청할 때
- 사용자가 특정 **주제에 대한 교육 영상**을 요청할 때
- **TTS 나레이션이 포함된 프레젠테이션 영상**을 만들 때

## 워크스페이스 구조

```
d:\server\playground\remotion\
├── shared/                    # 재사용 가능한 공유 자원
│   ├── schemas/lecture-data.ts   # 데이터 스키마 (TypeScript)
│   ├── components/               # Remotion 컴포넌트
│   │   ├── TitleCard.tsx
│   │   ├── Slide.tsx
│   │   └── LectureComposition.tsx
│   └── scripts/                  # 자동화 스크립트
│       ├── generate-audio.mjs    # TTS 오디오 생성
│       ├── generate-silence.mjs  # 무음 fallback
│       └── bootstrap.mjs         # 프로젝트 생성 + shared 복사
├── qwen3-tts/                 # TTS Docker 서버
└── <project-name>/            # 생성된 Remotion 프로젝트
```

## 파이프라인 단계

전체 파이프라인은 [rules/pipeline.md](rules/pipeline.md)에 상세히 기술되어 있습니다. 반드시 읽고 그 순서를 따르세요.

### 요약

1. **강의 데이터 생성** → [rules/data-schema.md](rules/data-schema.md)
2. **Remotion 프로젝트 생성** → `node shared/scripts/bootstrap.mjs <project-name>`
3. **TTS 오디오 생성** → [rules/tts-integration.md](rules/tts-integration.md)
4. **프리뷰 & 렌더링** → [rules/rendering.md](rules/rendering.md)

## 데이터 스키마

강의 데이터 스키마에 대한 상세 정보는 [rules/data-schema.md](rules/data-schema.md)를 참조하세요.

## TTS 연동

Qwen3-TTS 서버와의 연동 방법은 [rules/tts-integration.md](rules/tts-integration.md)를 참조하세요.

## 렌더링

영상 렌더링 및 프리뷰에 대한 정보는 [rules/rendering.md](rules/rendering.md)를 참조하세요.

## 컴포넌트 커스터마이징

shared 컴포넌트를 프로젝트별로 수정하는 방법은 [rules/components.md](rules/components.md)를 참조하세요.
