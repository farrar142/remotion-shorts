# Rendering — 영상 렌더링 가이드

## 미리보기 (Remotion Studio)

```bash
cd <프로젝트폴더>
npx remotion studio
```

- 브라우저에서 `http://localhost:3000` 으로 접속
- Composition: `Lecture`
- 실시간으로 수정 사항 반영 (HMR)

## 최종 렌더링

### 기본 MP4 렌더링

```bash
cd sources/<강의id>
npx remotion render src/index.ts Lecture ../../outputs/<강의id>.mp4
```

### 옵션

| 옵션 | 설명 |
|------|------|
| `--codec h264` | H.264 코덱 (기본) |
| `--codec h265` | H.265 코덱 (더 작은 파일) |
| `--crf 18` | 화질 (낮을수록 고화질, 기본 18) |
| `--concurrency 50%` | CPU 사용률 |
| `--log-level verbose` | 상세 로그 |

### 예시

```bash
# Full HD, 고화질
npx remotion render src/index.ts Lecture ../../outputs/lecture.mp4 --codec h264 --crf 16

# 빠른 테스트 (저화질)
npx remotion render src/index.ts Lecture ../../outputs/test.mp4 --crf 28
```

## 렌더링 전 체크리스트

1. ✅ `src/data/lecture.json`에 올바른 강의 데이터가 있는가?
2. ✅ `public/audio/` 폴더에 각 슬라이드의 WAV 파일이 있는가?
3. ✅ `lecture.json`의 `audioFile` 필드가 올바른 경로를 가리키는가?
4. ✅ `npm install`이 완료되었는가?

## Composition 구조

```
Root.tsx
  └── Composition id="Lecture"
        └── LectureComposition
              ├── Sequence: TitleCard (3초)
              ├── Sequence: Slide[0] (durationSec)
              ├── Sequence: Slide[1] (durationSec)
              └── ...
```

- 총 프레임 수: `getTotalFrames(lectureData)`
- 해상도/fps: `lectureData.video`에서 자동 결정

## 출력 파일 위치

렌더링된 파일은 프로젝트의 `out/` 폴더에 저장됩니다:
```
<프로젝트폴더>/out/<강의id>.mp4
```
