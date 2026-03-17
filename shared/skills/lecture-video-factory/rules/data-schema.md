# Data Schema — 강의 데이터 구조

## LectureData 인터페이스

`shared/schemas/lecture-data.ts`에 정의된 TypeScript 인터페이스입니다.

```typescript
interface SlideData {
  id: string;          // 영문 kebab-case, 파일명으로 사용
  title: string;       // 슬라이드 제목
  narration: string;   // TTS 나레이션 텍스트
  bullets: string[];   // 화면에 표시할 불릿 포인트
  code?: {             // 코드 블록 (선택)
    language: string;
    content: string;
  };
  durationSec: number; // 지속 시간(초)
  audioFile?: string;  // TTS 생성 후 채워지는 오디오 경로
}

interface LectureData {
  id: string;          // 강의 ID (프로젝트 폴더명)
  title: string;       // 강의 제목
  subtitle: string;    // 강의 부제목
  slides: SlideData[];
  tts: {
    speaker: string;   // TTS 스피커
    language: string;  // 언어
    instruct?: string; // 음성 스타일 지시
  };
  video: {
    width: number;     // 영상 너비 (1920 권장)
    height: number;    // 영상 높이 (1080 권장)
    fps: number;       // 프레임레이트 (30 권장)
  };
}
```

## 슬라이드 작성 가이드라인

### 나레이션
- TTS 엔진이 자연스럽게 읽을 수 있는 완전한 문장으로 작성
- 약어는 풀어서 쓰기 (ROS2 → "로스 투", API → "에이 피 아이")
- 한 슬라이드에 2~4문장 적정
- 코드 설명 시 코드를 읽어주지 말고 설명만

### durationSec 추정
- 한국어: `Math.ceil(narration.length / 5) + 2`
- 영어: `Math.ceil(narration.split(' ').length / 2.5) + 2`
- 최소 5초, 최대 30초
- TTS 생성 후 실제 길이로 자동 업데이트됨

### bullets
- 3~5개가 가장 보기 좋음
- 간결하게 (한 줄에 10단어 이내)

### code (선택)
- `language`: 구문 강조용 언어명 (`python`, `cpp`, `bash` 등)
- `content`: 10줄 이내의 핵심 코드
- 코드가 있으면 화면이 2분할 (왼쪽 불릿, 오른쪽 코드)

## TTS 스피커 목록

| 스피커 | 추천 언어 | 특성 |
|--------|-----------|------|
| Sohee | Korean | 여성, 차분한 톤 |
| Vivian | English | 여성, 명확한 발음 |
| Serena | English | 여성, 부드러운 톤 |
| Dylan | English | 남성, 전문적 |
| Eric | English | 남성 |
| Ryan | English | 남성 |
| Aiden | English | 남성 |
| Uncle_Fu | Chinese | 남성 |
| Ono_Anna | Japanese | 여성 |

## 비디오 설정 프리셋

| 용도 | width | height | fps |
|------|-------|--------|-----|
| Full HD (기본) | 1920 | 1080 | 30 |
| HD | 1280 | 720 | 30 |
| 4K | 3840 | 2160 | 30 |
| YouTube Shorts | 1080 | 1920 | 30 |
