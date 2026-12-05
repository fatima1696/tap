import type React from "react";
import type { SceneProps } from "../lib/types";
import { WaterHook, WaterTap, WaterGravity, WaterFlux, WaterDoor, WaterSpeed, WaterDrops } from "./TapScenes";

/** Names used in the plan's `component` field. */
export const SCENE_REGISTRY: Record<string, React.FC<SceneProps>> = {
  WaterHook, WaterTap, WaterGravity, WaterFlux, WaterDoor, WaterSpeed, WaterDrops,
};
