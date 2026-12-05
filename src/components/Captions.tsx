import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { chunkWords, fallbackWords } from "../lib/captions";
import { pulse } from "../lib/motion";
import { ANTON, COLORS } from "../theme";
import type { ScriptData } from "../lib/types";

/** Short caps captions from Whisper word times (or evenly spread sentence words when there are none). */
export const Captions: React.FC<{ data: ScriptData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const chunks = useMemo(() => {
    const words = data.words?.length ? data.words : fallbackWords(data.sentences, data.sentenceTimes, data.meta.durationSec);
    return chunkWords(words, 3, 1.5);
  }, [data]);
  const c = chunks.find((k) => t >= k.start && t < k.end + 0.05);
  if (!c) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: "13%", pointerEvents: "none" }}>
      <div style={{ display: "flex", gap: 22, fontFamily: ANTON, fontSize: 78, textTransform: "uppercase", color: COLORS.white }}>
        {c.words.map((w, i) => (
          <span key={i} style={{
            transform: `scale(${1 + 0.12 * pulse(t, w.start, 0.25)})`, display: "inline-block",
            WebkitTextStroke: "7px #000", paintOrder: "stroke fill", textShadow: "0 5px 0 rgba(0,0,0,0.5)",
            color: t >= w.start && t < w.end ? COLORS.teal : COLORS.white,
          }}>{w.text.replace(/[.,!?;:]$/, "")}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
