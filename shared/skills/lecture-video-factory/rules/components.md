# Components — 공유 컴포넌트 가이드

## 컴포넌트 목록

### TitleCard.tsx
강의 시작 시 표시되는 타이틀 화면.

**Props:**
- `title: string` — 강의 제목
- `subtitle: string` — 강의 부제목

**특징:**
- 3초 표시 (TITLE_CARD_DURATION_SEC)
- 제목 fade-in + spring 애니메이션
- 부제목 지연 fade-in
- 어두운 그라데이션 배경 (slate-900 → blue-950)

### Slide.tsx
각 슬라이드 화면.

**Props:**
- `title: string` — 슬라이드 제목
- `bullets: string[]` — 불릿 포인트 배열
- `code?: { language: string; content: string }` — 코드 블록 (선택)
- `audioFile?: string` — TTS 오디오 파일 경로 (선택)

**특징:**
- 불릿 포인트 순차 spring 애니메이션
- 코드가 있으면 2분할 레이아웃 (왼쪽 불릿, 오른쪽 코드)
- 코드 블록에 터미널 스타일 장식 (빨/노/초 dot)
- `audioFile`이 있으면 `<Audio>` 컴포넌트로 재생

### LectureComposition.tsx
전체 강의를 조합하는 메인 컴포넌트.

**Props:**
- `data: LectureData` — 강의 데이터 객체

**특징:**
- `Sequence`로 TitleCard → Slide[] 순차 배치
- 각 Sequence의 프레임 수는 `slide.durationSec * fps`

## 커스터마이징

### 색상 변경
`TitleCard.tsx`와 `Slide.tsx`의 Tailwind 클래스를 수정합니다:

```tsx
// 기본 (어두운 테마)
className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900"

// 밝은 테마
className="bg-gradient-to-br from-white via-blue-50 to-white"
```

### 새 슬라이드 타입 추가

1. `shared/components/`에 새 컴포넌트 생성 (예: `ImageSlide.tsx`)
2. `SlideData`에 타입 필드 추가: `type?: 'default' | 'image'`
3. `LectureComposition.tsx`에서 타입에 따라 분기:

```tsx
{slide.type === 'image' ? (
  <ImageSlide ... />
) : (
  <Slide ... />
)}
```

### 트랜지션 추가

Remotion의 `@remotion/transitions` 패키지를 사용:

```bash
npm i @remotion/transitions
```

```tsx
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
```

## import 경로 규칙

shared에서 복사된 파일의 프로젝트 내 경로:

```
src/
  ├── components/
  │   ├── TitleCard.tsx
  │   ├── Slide.tsx
  │   └── LectureComposition.tsx    → import from "../schemas/lecture-data"
  ├── schemas/
  │   └── lecture-data.ts
  └── data/
      └── lecture.json
```

- 컴포넌트 간 참조: `./컴포넌트명`
- 스키마 참조: `../schemas/lecture-data`
- JSON 데이터: `../data/lecture.json` (Root.tsx에서 import)
