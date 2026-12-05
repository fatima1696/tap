import React from "react";
import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import type { ScriptData } from "../lib/types";

const BED_VOL = 0.14;
/** Music bed (looped, faded in/out, quiet under the voice) plus one short Audio per effect cue. */
export const SoundTrack: React.FC<{ data: ScriptData }> = ({ data }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const { bedFile } = data.meta;
  return (
    <>
      {bedFile && (
        <Audio src={staticFile(bedFile)} loop
          volume={(f: number) => BED_VOL * Math.min(1, f / fps, Math.max(0, (durationInFrames - f) / (1.5 * fps)))} />
      )}
      {(data.sfx ?? []).map((c, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(c.at * fps))} durationInFrames={Math.ceil(2 * fps)} layout="none">
          <Audio src={staticFile(c.file)} volume={c.vol} playbackRate={c.rate ?? 1} />
        </Sequence>
      ))}
    </>
  );
};
