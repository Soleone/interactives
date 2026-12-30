import type { MakeBehavior } from "./behavior.ts";
import { counterweightGate } from "./counterweight-gate.ts";
import { crumbleFloor } from "./crumble-floor.ts";
import { elevator } from "./elevator.ts";
import { hangingBridge } from "./hanging-bridge.ts";
import { hangingCloth } from "./hanging-cloth.ts";
import { hangingStrand } from "./hanging-strand.ts";
import { movingPart } from "./moving-part.ts";
import type { Setting } from "./settings.ts";
import { surfaceSpline } from "./surface-spline.ts";

export type Kind = {
  make: MakeBehavior;
  /** Which of its settings make no difference to it here. */
  unseen: string[];
  /** What a click on it does. */
  verb?: string;
  /** Someone can walk through it, or balls can fall on it. */
  walk?: boolean;
  balls?: boolean;
};

/** By Unreal class: how it behaves here. */
export const behaviors: Record<string, Kind> = {
  MovingPart: { make: movingPart, unseen: [], verb: "Open or close", balls: true },
  HangingBridge: {
    make: hangingBridge,
    unseen: ["CreakVolume", "CreakGap"],
    verb: "Shake",
    walk: true,
    balls: true,
  },
  HangingStrand: {
    make: hangingStrand,
    unseen: ["Volume", "LoudSpeed", "SoundGap"],
    verb: "Push",
    walk: true,
  },
  SurfaceSpline: {
    make: surfaceSpline,
    unseen: ["SnapSearchRadius", "SurfaceOffset", "bRooted"],
  },
  Elevator: {
    make: elevator,
    unseen: ["PlateDelay", "bRestores", "bLockedFromBottom", "bLockedFromTop"],
    verb: "Ride",
    balls: true,
  },
  CounterweightGate: {
    make: counterweightGate,
    unseen: ["bOneShot", "bRestores"],
    verb: "Open or close",
    balls: true,
  },
  CrumbleFloor: { make: crumbleFloor, unseen: [], verb: "Step on it", balls: true },
  HangingCloth: { make: hangingCloth, unseen: ["bTearable"], verb: "Tear or mend" },
};

/** Sounds, materials and what only matters in a level can't be seen in the preview. */
export const unseen = (type: string, setting: Setting) =>
  setting.type === "asset" || Boolean(behaviors[type]?.unseen.includes(setting.name));
