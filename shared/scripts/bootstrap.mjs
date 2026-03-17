/**
 * bootstrap.mjs
 *
 * 새로운 강의 영상 Remotion 프로젝트를 생성하고 shared/ 자원을 복사합니다.
 *
 * 사용법:
 *   node bootstrap.mjs <project-name>
 *
 * 수행 내용:
 *   1. Remotion 프로젝트를 직접 scaffolding (create-video 대신)
 *   2. npm install 실행
 *   3. shared/ 의 schemas, components, scripts, styles를 프로젝트로 복사
 *   4. Root.tsx, lecture-data.json 템플릿 배치
 */

import { execSync } from "child_process";
import {
  cpSync,
  mkdirSync,
  writeFileSync,
  existsSync,
} from "fs";
import { join, resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SHARED_DIR = resolve(__dirname, "..");
const WORKSPACE_DIR = resolve(SHARED_DIR, "..");
const SOURCES_DIR = resolve(WORKSPACE_DIR, "sources");
const OUTPUTS_DIR = resolve(WORKSPACE_DIR, "outputs");

// ── Remotion 프로젝트 템플릿 ────────────────────────────────────────
const REMOTION_VERSION = "4.0.436";
const REACT_VERSION = "19.2.3";

function scaffoldPackageJson(projectName) {
  return JSON.stringify(
    {
      name: projectName,
      version: "1.0.0",
      description: `${projectName} lecture video`,
      scripts: {
        dev: "remotion studio",
        build: "remotion bundle",
        upgrade: "remotion upgrade",
        lint: "eslint src && tsc",
      },
      dependencies: {
        "@remotion/cli": REMOTION_VERSION,
        "@remotion/tailwind-v4": REMOTION_VERSION,
        react: REACT_VERSION,
        "react-dom": REACT_VERSION,
        remotion: REMOTION_VERSION,
        tailwindcss: "4.0.0",
      },
      devDependencies: {
        "@remotion/eslint-config-flat": REMOTION_VERSION,
        "@types/react": "19.2.7",
        "@types/web": "0.0.166",
        eslint: "9.19.0",
        prettier: "3.8.1",
        typescript: "5.9.3",
      },
      sideEffects: ["*.css"],
    },
    null,
    2
  );
}

const TSCONFIG = JSON.stringify(
  {
    compilerOptions: {
      target: "ES2018",
      module: "commonjs",
      jsx: "react-jsx",
      strict: true,
      noUnusedLocals: true,
      resolveJsonModule: true,
      esModuleInterop: true,
      forceConsistentCasingInFileNames: true,
    },
    exclude: ["remotion.config.ts"],
  },
  null,
  2
);

const REMOTION_CONFIG = `import { Config } from "@remotion/cli/config";
import { enableTailwind } from "@remotion/tailwind-v4";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.overrideWebpackConfig(enableTailwind);
`;

const INDEX_TS = `import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";

registerRoot(RemotionRoot);
`;

const INDEX_CSS = `@import "tailwindcss";
`;

const GITIGNORE = `node_modules
dist
.DS_Store
.env
out
`;

const PRETTIERRC = JSON.stringify(
  { useTabs: false, bracketSpacing: true, tabWidth: 2 },
  null,
  2
);

const ESLINT_CONFIG = `import { config } from "@remotion/eslint-config-flat";

export default config;
`;

// ─────────────────────────────────────────────────────────────────────

function main() {
  const projectName = process.argv[2];
  if (!projectName) {
    console.error("사용법: node bootstrap.mjs <project-name>");
    process.exit(1);
  }

  mkdirSync(SOURCES_DIR, { recursive: true });
  mkdirSync(OUTPUTS_DIR, { recursive: true });

  const projectDir = resolve(SOURCES_DIR, projectName);

  // 1. Remotion 프로젝트 scaffolding
  if (existsSync(projectDir)) {
    console.log(`⚠️ 프로젝트 폴더가 이미 존재합니다: ${projectDir}`);
    console.log(`   기존 폴더에 shared 파일만 복사합니다.\n`);
  } else {
    console.log(`📦 Remotion 프로젝트 scaffolding: ${projectName}`);
    mkdirSync(join(projectDir, "src"), { recursive: true });
    mkdirSync(join(projectDir, "public"), { recursive: true });

    writeFileSync(join(projectDir, "package.json"), scaffoldPackageJson(projectName));
    writeFileSync(join(projectDir, "tsconfig.json"), TSCONFIG);
    writeFileSync(join(projectDir, "remotion.config.ts"), REMOTION_CONFIG);
    writeFileSync(join(projectDir, "src", "index.ts"), INDEX_TS);
    writeFileSync(join(projectDir, "src", "index.css"), INDEX_CSS);
    writeFileSync(join(projectDir, ".gitignore"), GITIGNORE);
    writeFileSync(join(projectDir, ".prettierrc"), PRETTIERRC);
    writeFileSync(join(projectDir, "eslint.config.mjs"), ESLINT_CONFIG);

    console.log("  ✅ 프로젝트 템플릿 파일 생성 완료");

    console.log("📥 npm install 실행 중...");
    execSync("npm install", { cwd: projectDir, stdio: "inherit" });
    console.log();
  }

  // 2. 디렉토리 구조 생성
  const srcDir = join(projectDir, "src");
  const dirs = [
    join(srcDir, "components"),
    join(srcDir, "schemas"),
    join(srcDir, "data"),
    join(projectDir, "public", "audio"),
    join(projectDir, "scripts"),
  ];
  for (const dir of dirs) {
    mkdirSync(dir, { recursive: true });
  }

  // 3. shared 파일 복사
  console.log("📋 shared 파일 복사 중...");

  // schemas
  cpSync(
    join(SHARED_DIR, "schemas", "lecture-data.ts"),
    join(srcDir, "schemas", "lecture-data.ts")
  );
  console.log("  ✅ schemas/lecture-data.ts");

  // components
  const components = ["TitleCard.tsx", "Slide.tsx", "LectureComposition.tsx"];
  for (const comp of components) {
    const src = join(SHARED_DIR, "components", comp);
    const dest = join(srcDir, "components", comp);
    cpSync(src, dest);
    console.log(`  ✅ components/${comp}`);
  }

  // scripts
  const scripts = ["generate-audio.mjs", "generate-silence.mjs"];
  for (const script of scripts) {
    cpSync(
      join(SHARED_DIR, "scripts", script),
      join(projectDir, "scripts", script)
    );
    console.log(`  ✅ scripts/${script}`);
  }

  // 4. Root.tsx 생성 (LectureComposition 기반)
  const rootContent = `import "./index.css";
import { Composition } from "remotion";
import { LectureComposition } from "./components/LectureComposition";
import lectureJson from "./data/lecture.json";
import type { LectureData } from "./schemas/lecture-data";
import { getTotalFrames } from "./schemas/lecture-data";

const data = lectureJson as LectureData;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Lecture"
        component={LectureComposition}
        defaultProps={{ data }}
        durationInFrames={getTotalFrames(data)}
        fps={data.video.fps}
        width={data.video.width}
        height={data.video.height}
      />
    </>
  );
};
`;
  writeFileSync(join(srcDir, "Root.tsx"), rootContent);
  console.log("  ✅ Root.tsx (LectureComposition 연결)");

  // 5. 샘플 lecture.json 생성
  const sampleLecture = {
    id: projectName,
    title: "강의 제목",
    subtitle: "강의 부제목",
    slides: [
      {
        id: "intro",
        title: "소개",
        narration: "이 강의에서는 주제에 대해 알아봅니다.",
        bullets: ["첫 번째 포인트", "두 번째 포인트"],
        durationSec: 5,
      },
    ],
    tts: {
      speaker: "Sohee",
      language: "Korean",
    },
    video: {
      width: 1920,
      height: 1080,
      fps: 30,
    },
  };

  const dataPath = join(srcDir, "data", "lecture.json");
  if (!existsSync(dataPath)) {
    writeFileSync(dataPath, JSON.stringify(sampleLecture, null, 2));
    console.log("  ✅ data/lecture.json (샘플)");
  }

  const outputFile = resolve(OUTPUTS_DIR, `${projectName}.mp4`);

  console.log(`\n🎉 프로젝트 준비 완료: ${projectDir}`);
  console.log(`\n다음 단계:`);
  console.log(`  1. src/data/lecture.json 에 강의 데이터 작성`);
  console.log(
    `  2. node scripts/generate-audio.mjs src/data/lecture.json  (TTS 오디오 생성)`
  );
  console.log(
    `     또는 node scripts/generate-silence.mjs src/data/lecture.json  (무음 fallback)`
  );
  console.log(`  3. cd sources/${projectName} && npx remotion studio  (미리보기)`);
  console.log(
    `  4. npx remotion render src/index.ts Lecture ${outputFile}  (렌더링)`
  );
}

main();
