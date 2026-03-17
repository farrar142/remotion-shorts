# Pipeline — 강의 영상 제작 전체 흐름

이 문서는 강의 영상을 자동으로 생성하는 전체 파이프라인을 설명합니다.
**반드시 이 순서대로** 진행하세요.

---

## Step 1: 강의 데이터 JSON 생성

사용자가 요청한 주제를 바탕으로 `LectureData` 스키마에 맞는 JSON을 생성합니다.

### 규칙
- `shared/schemas/lecture-data.ts`의 `LectureData` 인터페이스를 정확히 따를 것
- 강의 ID는 영문 kebab-case (예: `ros2-basics`, `python-intro`)
- 각 슬라이드의 `narration`은 TTS로 읽힐 실제 문장으로 작성
- `durationSec`은 나레이션 길이에 맞게 추정 (한국어: 글자 수 ÷ 5, 영어: 단어 수 ÷ 2.5, 최소 5초)
- 스피커: 한국어 → `Sohee`, 영어 → `Vivian` 추천
- 슬라이드 5~10개가 적절 (1분 영상 기준)
- **반드시 JSON 파일로 저장** (이후 스크립트들이 이 파일을 참조)

### 예시

```json
{
  "id": "ros2-basics",
  "title": "ROS2 기초",
  "subtitle": "Robot Operating System 2 입문",
  "slides": [
    {
      "id": "what-is-ros2",
      "title": "ROS2란?",
      "narration": "ROS2는 로봇 개발을 위한 오픈소스 프레임워크입니다.",
      "bullets": ["오픈소스 로봇 프레임워크", "DDS 기반 통신"],
      "durationSec": 8
    }
  ],
  "tts": { "speaker": "Sohee", "language": "Korean" },
  "video": { "width": 1920, "height": 1080, "fps": 30 }
}
```

---

## Step 2: Remotion 프로젝트 생성 및 shared 파일 복사

터미널에서 bootstrap 스크립트를 실행합니다:

```bash
cd d:\server\playground\remotion
node shared/scripts/bootstrap.mjs <강의id>
```

프로젝트는 `sources/<강의id>/` 아래에 생성됩니다.

이 스크립트가 수행하는 작업:
1. Remotion 프로젝트를 직접 scaffolding (package.json, tsconfig, remotion.config 등 생성)
2. `npm install` 실행
3. `shared/` 의 schemas, components, scripts를 새 프로젝트로 복사
4. `Root.tsx`를 LectureComposition 기반으로 생성

### 중요
- 프로젝트가 이미 존재하면 shared 파일만 복사됨
- 생성 후 `src/data/lecture.json`에 Step 1에서 만든 데이터를 넣어야 함

---

## Step 3: 강의 데이터를 프로젝트에 배치

Step 1에서 생성한 JSON 데이터를 프로젝트의 `src/data/lecture.json`에 저장합니다.

```bash
# bootstrap이 샘플을 생성하므로, 실제 데이터로 교체
```

파일을 직접 생성하거나 `create_file` 도구를 사용하세요.

---

## Step 4: TTS 오디오 생성

### Qwen3-TTS 서버가 실행 중인 경우

```bash
cd <프로젝트폴더>
node scripts/generate-audio.mjs src/data/lecture.json --output-dir public/audio
```

- TTS 서버 주소 기본값: `http://localhost:9100`
- 다른 주소: `--tts-url http://host:port`
- 생성된 WAV 파일은 `public/audio/`에 저장됨
- `lecture.json`의 `audioFile`과 `durationSec`이 자동 업데이트됨

### TTS 서버를 사용할 수 없는 경우

```bash
node scripts/generate-silence.mjs src/data/lecture.json --output-dir public/audio
```

- 각 슬라이드의 `durationSec`에 맞는 무음 WAV 파일 생성
- TTS 없이도 영상 구조를 확인할 수 있음

---

## Step 5: 미리보기 (선택)

```bash
cd <프로젝트폴더>
npx remotion studio
```

브라우저에서 `http://localhost:3000`으로 접속하여 영상을 미리 확인합니다.

---

## Step 6: 영상 렌더링

```bash
cd sources/<강의id>
npx remotion render src/index.ts Lecture ../../outputs/<강의id>.mp4
```

- Composition ID는 `Lecture` (Root.tsx에 정의됨)
- 출력 파일: `outputs/<강의id>.mp4` (워크스페이스 루트 기준)
- 영상 설정(해상도, fps)은 lecture.json의 `video` 필드를 따름

---

## 전체 한 줄 명령

```bash
cd d:\server\playground\remotion && \
node shared/scripts/bootstrap.mjs my-lecture && \
cd sources/my-lecture && \
node scripts/generate-silence.mjs src/data/lecture.json && \
npx remotion render src/index.ts Lecture ../../outputs/my-lecture.mp4
```

(TTS 사용 시 `generate-silence.mjs`를 `generate-audio.mjs`로 교체)
