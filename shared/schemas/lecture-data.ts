/**
 * 강의 영상 데이터 스키마
 * AI가 이 스키마에 맞춰 강의 데이터를 생성합니다.
 */

export interface SlideData {
  /** 슬라이드 고유 ID (영문, 파일명으로 사용됨) */
  id: string;
  /** 슬라이드 제목 */
  title: string;
  /** TTS로 읽을 나레이션 텍스트 */
  narration: string;
  /** 화면에 표시할 불릿 포인트 */
  bullets: string[];
  /** 코드 스니펫 (선택) */
  code?: { language: string; content: string };
  /** 슬라이드 지속 시간(초) — TTS 오디오 길이 기반으로 자동 계산 가능 */
  durationSec: number;
  /** TTS 생성된 오디오 파일 경로 (generate-audio 스크립트가 채움) */
  audioFile?: string;
}

export interface LectureData {
  /** 강의 고유 ID (영문, 폴더명으로 사용) */
  id: string;
  /** 강의 제목 */
  title: string;
  /** 강의 부제목 */
  subtitle: string;
  /** 슬라이드 배열 */
  slides: SlideData[];
  /** TTS 설정 */
  tts: {
    speaker: string;
    language: string;
    instruct?: string;
  };
  /** 영상 설정 */
  video: {
    width: number;
    height: number;
    fps: number;
  };
}

/** 타이틀 카드 지속 시간(초) */
export const TITLE_CARD_DURATION_SEC = 3;

/** 총 강의 길이(초) 계산 */
export function getTotalDuration(data: LectureData): number {
  return (
    TITLE_CARD_DURATION_SEC +
    data.slides.reduce((acc, s) => acc + s.durationSec, 0)
  );
}

/** 총 프레임 수 계산 */
export function getTotalFrames(data: LectureData): number {
  return Math.ceil(getTotalDuration(data) * data.video.fps);
}
