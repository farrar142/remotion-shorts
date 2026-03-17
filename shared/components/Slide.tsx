import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Audio,
  staticFile,
} from "remotion";

interface SlideProps {
  title: string;
  bullets: string[];
  code?: { language: string; content: string };
  audioFile?: string;
}

export const Slide: React.FC<SlideProps> = ({
  title,
  bullets,
  code,
  audioFile,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill className="flex flex-col bg-gradient-to-br from-slate-900 to-slate-800">
      {/* 오디오 */}
      {audioFile ? <Audio src={staticFile(audioFile)} /> : null}

      {/* 헤더 */}
      <div
        className="px-16 pt-12 pb-6"
        style={{ opacity: titleOpacity }}
      >
        <h2 className="text-4xl font-bold text-white">{title}</h2>
        <div className="h-1 w-24 bg-blue-500 mt-4 rounded" />
      </div>

      {/* 본문 영역 */}
      <div className="flex flex-1 px-16 pb-12 gap-8 overflow-hidden">
        {/* 불릿 포인트 */}
        <div className={code ? "w-1/2" : "w-full"}>
          <ul className="space-y-4">
            {bullets.map((bullet, i) => {
              const delay = 10 + i * 8;
              const bulletProgress = spring({
                frame: frame - delay,
                fps,
                config: { damping: 15, stiffness: 100 },
              });
              return (
                <li
                  key={i}
                  className="flex items-start gap-3"
                  style={{
                    opacity: interpolate(bulletProgress, [0, 1], [0, 1]),
                    transform: `translateX(${interpolate(bulletProgress, [0, 1], [30, 0])}px)`,
                  }}
                >
                  <span className="text-blue-400 mt-1 text-xl">●</span>
                  <span className="text-xl text-gray-200 leading-relaxed">
                    {bullet}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* 코드 블록 (선택) */}
        {code ? (
          <div className="w-1/2">
            <div
              className="bg-gray-950 rounded-xl p-6 h-full border border-gray-700"
              style={{
                opacity: interpolate(frame, [15, 25], [0, 1], {
                  extrapolateRight: "clamp",
                }),
              }}
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span className="ml-3 text-gray-500 text-sm">
                  {code.language}
                </span>
              </div>
              <pre className="text-sm text-green-400 font-mono whitespace-pre-wrap leading-relaxed overflow-hidden">
                {code.content}
              </pre>
            </div>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
