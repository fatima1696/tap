import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { ScriptData } from "./lib/types";
import { resolve } from "./lib/resolve";
import { SCENE_REGISTRY } from "./scenes/registry";
import { Pill, BigNumber, TitleCard } from "./components/Overlays";
import { Captions } from "./components/Captions";
import { SoundTrack } from "./components/SoundTrack";

/** Cross-fade a scene in over `frames` (the previous scene keeps playing underneath). */
const FadeIn: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const f = useCurrentFrame();
  const o = frames > 0 ? interpolate(f, [0, frames], [0, 1], { extrapolateRight: "clamp" }) : 1;
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Short: React.FC<{ data: ScriptData }> = ({ data }) => {
  const { fps } = useVideoConfig();
  const R = resolve(data);
  const fr = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{ background: "#0a1930" }}>
      {R.scenes.map((s, i) => {
        const C = SCENE_REGISTRY[s.component];
        if (!C) throw new Error(`Scene component "${s.component}" is not in scenes/registry.ts`);
        const nextXf = R.scenes[i + 1]?.xf ?? 0;
        return (
          <Sequence key={s.id} from={fr(s.from)} durationInFrames={Math.max(1, fr(s.len) + fr(nextXf))}>
            <FadeIn frames={fr(s.xf ?? 0)}>
              <C meta={data.meta} params={{ marks: s.marks, len: s.len }} />
            </FadeIn>
          </Sequence>
        );
      })}
      {R.overlays.map((o, i) => (
        <Sequence key={i} from={fr(o.from)} durationInFrames={Math.max(1, fr(o.to - o.from))} layout="none">
          {o.type === "pill" && <Pill text={o.text ?? ""} x={o.x ?? 0.5} y={o.y ?? 0.22} dur={o.to - o.from} />}
          {o.type === "number" && <BigNumber text={o.text ?? ""} x={o.x ?? 0.5} y={o.y ?? 0.19} dur={o.to - o.from} />}
          {o.type === "title" && <TitleCard line1={o.line1 ?? ""} line2={o.line2 ?? ""} dur={o.to - o.from} />}
        </Sequence>
      ))}
      <Captions data={data} />
      {data.meta.voiceFile && <Audio src={staticFile(data.meta.voiceFile)} />}
      <SoundTrack data={data} />
    </AbsoluteFill>
  );
};
