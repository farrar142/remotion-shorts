import React from "react";
import { Sequence } from "remotion";
import { TitleCard } from "./TitleCard";
import { Slide } from "./Slide";
import type { LectureData } from "../schemas/lecture-data";
import { TITLE_CARD_DURATION_SEC } from "../schemas/lecture-data";

interface LectureCompositionProps {
  data: LectureData;
}

export const LectureComposition: React.FC<LectureCompositionProps> = ({
  data,
}) => {
  const { fps } = data.video;
  const titleFrames = TITLE_CARD_DURATION_SEC * fps;

  let currentFrame = titleFrames;

  return (
    <>
      {/* 타이틀 카드 */}
      <Sequence from={0} durationInFrames={titleFrames}>
        <TitleCard title={data.title} subtitle={data.subtitle} />
      </Sequence>

      {/* 각 슬라이드 */}
      {data.slides.map((slide) => {
        const slideFrames = Math.ceil(slide.durationSec * fps);
        const from = currentFrame;
        currentFrame += slideFrames;

        return (
          <Sequence key={slide.id} from={from} durationInFrames={slideFrames}>
            <Slide
              title={slide.title}
              bullets={slide.bullets}
              code={slide.code}
              audioFile={slide.audioFile}
            />
          </Sequence>
        );
      })}
    </>
  );
};
