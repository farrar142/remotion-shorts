/**
 * generate-audio.mjs
 *
 * Qwen3-TTS API를 호출하여 각 슬라이드의 나레이션 오디오를 생성합니다.
 * 생성된 WAV 파일은 프로젝트의 public/ 폴더에 저장됩니다.
 *
 * 사용법:
 *   node generate-audio.mjs <lecture-data.json> [--output-dir <dir>] [--tts-url <url>]
 *
 * 예:
 *   node generate-audio.mjs ./src/data/lecture.json --output-dir ./public/audio
 */

import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join, resolve } from "path";

const TTS_API_URL = getArg("--tts-url") || "http://localhost:9100";

async function main() {
  const jsonPath = process.argv[2];
  if (!jsonPath) {
    console.error("사용법: node generate-audio.mjs <lecture-data.json>");
    process.exit(1);
  }

  const outputDir = resolve(getArg("--output-dir") || "./public/audio");
  mkdirSync(outputDir, { recursive: true });

  const lecture = JSON.parse(readFileSync(resolve(jsonPath), "utf-8"));
  const { tts, slides } = lecture;

  console.log(`🎙️ TTS 서버: ${TTS_API_URL}`);
  console.log(`📁 출력 폴더: ${outputDir}`);
  console.log(`📝 슬라이드 ${slides.length}개 처리 시작\n`);

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const filename = `${slide.id}.wav`;
    const filepath = join(outputDir, filename);

    console.log(`[${i + 1}/${slides.length}] "${slide.title}" 생성 중...`);

    try {
      const payload = {
        text: slide.narration,
        language: tts.language || "Auto",
        speaker: tts.speaker || "Vivian",
      };
      if (tts.instruct) {
        payload.instruct = tts.instruct;
      }

      const resp = await fetch(`${TTS_API_URL}/custom_voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
      }

      const data = await resp.json();
      const audioBytes = Buffer.from(data.audio_base64, "base64");
      writeFileSync(filepath, audioBytes);

      // 오디오 길이 추정 (WAV: 헤더 44바이트, 24kHz, 16bit, mono)
      const sampleRate = data.sample_rate || 24000;
      const durationSec = (audioBytes.length - 44) / (sampleRate * 2);

      // lecture data에 오디오 정보 반영
      slide.audioFile = `audio/${filename}`;
      slide.durationSec = Math.ceil(durationSec) + 1; // 1초 여유

      console.log(
        `  ✅ ${filename} (${durationSec.toFixed(1)}s, ${(audioBytes.length / 1024).toFixed(0)}KB)`
      );
    } catch (err) {
      console.error(`  ❌ 실패: ${err.message}`);
      console.log(`  ⏭️ 무음 fallback 사용`);
      // 무음 fallback — generate-silence.mjs 또는 기본 durationSec 유지
    }
  }

  // 업데이트된 lecture data 저장
  const updatedPath = resolve(jsonPath);
  writeFileSync(updatedPath, JSON.stringify(lecture, null, 2), "utf-8");
  console.log(`\n✅ 완료. 업데이트된 데이터: ${updatedPath}`);
}

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 ? process.argv[idx + 1] : null;
}

main().catch((err) => {
  console.error("치명적 오류:", err);
  process.exit(1);
});
