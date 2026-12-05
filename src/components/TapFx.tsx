// Screen-space treatments. All frame-driven, no CSS transitions.
import React from "react";
import { AbsoluteFill } from "remotion";
import { pulse } from "../lib/motion";

/** Slow drifting gradient behind the (transparent) 3D layer. */
export const Backdrop: React.FC<{ t: number; macro?: boolean }> = ({ t, macro = false }) => {
  const ang = 170 + 12 * Math.sin(t * 0.35);
  const mid = 50 + 10 * Math.sin(t * 0.5);
  const c1 = macro ? "#0a1a26" : "#0b1a30";
  const c2 = macro ? "#15405c" : "#16405a";
  return <AbsoluteFill style={{ background: `linear-gradient(${ang}deg, ${c1}, ${c2} ${mid}%, #0b1a30)` }} />;
};

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);

/** Short white pop on an impact beat. */
export const Flash: React.FC<{ t: number; at: number; dur?: number; peak?: number }> = ({ t, at, dur = 0.14, peak = 0.5 }) => {
  const o = pulse(t, at, dur) * peak;
  return o > 0.001 ? <AbsoluteFill style={{ background: "#ffffff", opacity: o, pointerEvents: "none" }} /> : null;
};
