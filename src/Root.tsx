import React from "react";
import { Composition } from "remotion";
import { Short } from "./Short";
import type { ScriptData } from "./lib/types";
import raw from "./data/script.json";

const data = raw as unknown as ScriptData;

export const RemotionRoot: React.FC = () => (
  <Composition
    id="TapWater"
    component={Short}
    durationInFrames={Math.round(data.meta.durationSec * data.meta.fps)}
    fps={data.meta.fps}
    width={data.meta.width}
    height={data.meta.height}
    defaultProps={{ data }}
  />
);
