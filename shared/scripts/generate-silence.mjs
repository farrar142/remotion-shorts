/**
 * generate-silence.mjs
 *
 * TTS 서버를 사용할 수 없을 때 무음 WAV 파일을 생성하는 fallback 스크립트.
 * 각 슬라이드의 durationSec에 맞춰 무음 오디오를 만듭니다.
 *
 * 사용법:
 *   node generate-silence.mjs <lecture-data.json> [--output-dir <dir>]
 */

import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join, resolve } from "path";

function createSilentWav(durationSec, sampleRate = 24000) {
  const numSamples = Math.ceil(durationSec * sampleRate);
  const dataSize = numSamples * 2; // 16-bit mono
  const buffer = Buffer.alloc(44 + dataSize);

  // WAV header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // chunk size
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32); // block align
  buffer.writeUInt16LE(16, 34); // bits per sample
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  // data is already zero-filled (silence)

  return buffer;
}

async function main() {
  const jsonPath = process.argv[2];
  if (!jsonPath) {
    console.error("사용법: node generate-silence.mjs <lecture-data.json>");
    process.exit(1);
  }

  const outputDir = resolve(
    process.argv.indexOf("--output-dir") !== -1
      ? process.argv[process.argv.indexOf("--output-dir") + 1]
      : "./public/audio"
  );
  mkdirSync(outputDir, { recursive: true });

  const lecture = JSON.parse(readFileSync(resolve(jsonPath), "utf-8"));

  console.log(`🔇 무음 오디오 생성`);
  console.log(`📁 출력 폴더: ${outputDir}\n`);

  for (const slide of lecture.slides) {
    const filename = `${slide.id}.wav`;
    const filepath = join(outputDir, filename);
    const wav = createSilentWav(slide.durationSec);
    writeFileSync(filepath, wav);
    slide.audioFile = `audio/${filename}`;
    console.log(`  ✅ ${filename} (${slide.durationSec}s 무음)`);
  }

  writeFileSync(resolve(jsonPath), JSON.stringify(lecture, null, 2), "utf-8");
  console.log(`\n✅ 완료.`);
}

main().catch((err) => {
  console.error("오류:", err);
  process.exit(1);
});
