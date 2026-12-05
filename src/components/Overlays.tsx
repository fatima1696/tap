// DOM overlays. Rendered inside a <Sequence>, so useCurrentFrame() is local to the overlay.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { overshoot, clamp01 } from "../lib/motion";
import { ANTON, INTER, COLORS } from "../theme";

const useLife = (dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const out = 1 - clamp01((t - (dur - 0.25)) / 0.25);   // 0.25 s fade-out at the end
  return { t, out };
};

export const Pill: React.FC<{ text: string; x: number; y: number; dur: number }> = ({ text, x, y, dur }) => {
  const { t, out } = useLife(dur);
  const s = overshoot(t, 0, 0.45, 0.12);
  return (
    <div style={{
      position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%, -50%) scale(${s})`, opacity: out,
      padding: "14px 34px", borderRadius: 999, background: "rgba(10,25,48,0.78)", border: `3px solid ${COLORS.teal}`,
      color: COLORS.white, fontFamily: INTER, fontWeight: 800, fontSize: 44, letterSpacing: 1, whiteSpace: "nowrap",
    }}>{text}</div>
  );
};

export const BigNumber: React.FC<{ text: string; x: number; y: number; dur: number }> = ({ text, x, y, dur }) => {
  const { t, out } = useLife(dur);
  const s = overshoot(t, 0, 0.5, 0.15);
  return (
    <div style={{
      position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, transform: `translate(-50%, -50%) scale(${s}) rotate(${(1 - s) * -8}deg)`,
      opacity: out, color: COLORS.teal, fontFamily: ANTON, fontSize: 240, lineHeight: 1,
      textShadow: "0 8px 0 rgba(0,0,0,0.45), 0 0 40px rgba(45,212,191,0.5)",
    }}>{text}</div>
  );
};

export const TitleCard: React.FC<{ line1: string; line2: string; dur: number }> = ({ line1, line2, dur }) => {
  const { t, out } = useLife(dur);
  const a = overshoot(t, 0.05, 0.5), b = overshoot(t, 0.2, 0.5);
  const base: React.CSSProperties = { fontFamily: ANTON, textAlign: "center", lineHeight: 1.05, textShadow: "0 6px 0 rgba(0,0,0,0.45)" };
  return (
    <AbsoluteFill style={{ opacity: out, pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: "9%", width: "100%" }}>
        <div style={{ ...base, fontSize: 92, color: COLORS.white, transform: `translateY(${(1 - a) * 60}px) scale(${0.9 + 0.1 * a})`, opacity: clamp01(a) }}>{line1}</div>
        <div style={{ ...base, fontSize: 118, color: COLORS.teal, transform: `translateY(${(1 - b) * 60}px) scale(${0.9 + 0.1 * b})`, opacity: clamp01(b) }}>{line2}</div>
      </div>
    </AbsoluteFill>
  );
};
