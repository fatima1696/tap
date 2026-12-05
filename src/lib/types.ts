export type Word = { text: string; start: number; end: number };
export type PlanScene = {
  id: string; component: string; sentences: [number, number]; xf?: number; xfStyle?: string; from?: number; to?: number;
};
export type Overlay = {
  type: "title" | "pill" | "number"; sentence: number; sentenceEnd?: number; offset?: number;
  x?: number; y?: number; text?: string; line1?: string; line2?: string; from?: number; to?: number;
};
export type SfxCue = { at: number; file: string; vol: number; rate?: number };
export type Meta = {
  id: string; family: string; fps: number; width: number; height: number; durationSec: number;
  plaque?: string; voiceFile?: string; bedFile?: string;
};
export type ScriptData = {
  meta: Meta; accents?: { match: string; color: string }[]; sentences: string[]; sentenceTimes: number[];
  scenes: PlanScene[]; overlays: Overlay[]; words?: Word[]; sfx?: SfxCue[];
};
/** What every scene component receives. marks[i] = scene-local start (s) of the scene's i-th sentence. */
export type SceneProps = { meta: Meta; params: { marks: number[]; len: number } };
