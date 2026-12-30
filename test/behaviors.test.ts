import { Box3, Vector3 } from "three";
import { expect, test } from "vite-plus/test";
import {
  behaviors,
  CUBE,
  defaultValues,
  interactives,
  inUse,
  placedSettings,
  snapPart,
  type Value,
} from "../src/index.ts";
import recorded from "../src/recordings.json" with { type: "json" };

const named = (name: string) => interactives.find((thing) => thing.name === name)!;

// Unreal's components by the setting that fills them. A kit's setting has the preset's name in it.
const slotOf: Record<string, string> = {
  TimberMesh: "PlankMesh",
  Pieces: "Piece",
  Attachments: "AttachmentMesh",
  Segments: "SegmentMesh",
  Platform: "PlatformMesh",
  FloorPlate: "PlateMesh",
  Posts: "PostMesh",
  BottomLever: "HandleMesh",
  TopLever: "HandleMesh",
  Bars: "BarMesh",
  Leaf: "LeafMesh",
  Lever: "HandleMesh",
  Links: "ChainMesh",
  Planks: "PlankMesh",
  Rod: "RodMesh",
};

// The recording says end_height_offset and tied where the class says EndHeightOffset and bTied.
const plain = (name: string) => name.replaceAll("_", "").toLowerCase();

test("moves: each supported Blueprint has a named, nonempty Unreal recording", () => {
  const names = new Set<string>();
  for (const recording of recorded.recordings) {
    expect(recording.name.trim()).not.toBe("");
    expect(names.has(recording.name), recording.name).toBe(false);
    names.add(recording.name);
    expect(recording.frames.length, recording.name).toBeGreaterThan(0);
  }
  for (const thing of interactives) {
    if (!behaviors[thing.type]) continue;
    expect(
      recorded.recordings.some((r) => r.blueprint === thing.name),
      thing.name,
    ).toBe(true);
  }
});

test.each(recorded.recordings.map((recording) => [recording.name, recording] as const))(
  "moves: %s, as Unreal does",
  (_name, recording) => {
    const thing = named(recording.blueprint);
    const values = defaultValues(thing);
    for (const [name, value] of Object.entries(recording.settings)) {
      const path = Object.keys(values).find((own) =>
        [plain(name), `b${plain(name)}`].includes(own.toLowerCase()),
      );
      expect(path, name).toBeDefined();
      values[path!] = value as Value;
    }
    const bounds = (slot: string) => {
      const mesh = String(values[slot]);
      const box = (recorded.bounds as Record<string, number[]>)[mesh.split(".").at(-1)!];
      return box ? new Box3(new Vector3(...box), new Vector3(...box.slice(3))) : CUBE;
    };
    const behavior = behaviors[thing.type].make(thing, values, bounds);
    if (recording.frames.length > 1) behavior.act(new Vector3(180, 60, 0));

    recording.frames.forEach((frame, index) => {
      if (index) for (let i = 0; i < recording.every; i++) behavior.step(recording.seconds, null);
      const parts = behavior.parts();
      const slots = Object.groupBy(
        Object.entries(frame) as [string, number[][]][],
        ([component]) => slotOf[component] ?? component,
      );
      for (const [component, together] of Object.entries(slots)) {
        const slot = component;
        const expected = together!.flatMap(([, places]) => places);
        const [, places] = Object.entries(parts).find(
          ([name]) => name === slot || name.endsWith(`.${slot}`),
        )!;
        expect(places.length, component).toBe(expected.length);
        expected.forEach(([x, y, z, qx, qy, qz, qw, ...scale], i) => {
          const where = `${component} ${i} in frame ${index}`;
          const { at, turn, scale: size } = places[i];
          expect(at.distanceTo(new Vector3(x, y, z)), where).toBeLessThan(0.2);
          // A quaternion and its negative are the same turn.
          expect(
            Math.abs(turn.x * qx + turn.y * qy + turn.z * qz + turn.w * qw),
            where,
          ).toBeGreaterThan(0.9999);
          expect(size.distanceTo(new Vector3(...scale)), where).toBeLessThan(0.01);
        });
      }
    });
  },
);

test("settings: a setting that depends on a switch is in use only then", () => {
  const strand = named("BP_HangingStrand");
  const end = placedSettings(strand.settings).find(({ path }) => path === "End")!;
  const load = placedSettings(strand.settings).find(({ path }) => path === "LoadMesh")!;
  const values = defaultValues(strand);
  expect([inUse(end, values), inUse(load, values)]).toEqual([false, true]);
  values.bTied = true;
  expect([inUse(end, values), inUse(load, values)]).toEqual([true, false]);
});

test("align: snap a scaled lid to the rim, then swing around its back edge", () => {
  const chest = named("BP_Chest");
  const frame = new Box3(new Vector3(-30, -50, 0), new Vector3(30, 50, 40));
  const lid = new Box3(new Vector3(-15, -50, -5), new Vector3(15, 50, 5));
  const settings = snapPart(
    { ...defaultValues(chest), "Part.RelativeScale3D": [2, 1, 1] },
    frame,
    lid,
    true,
  );
  expect(settings["Part.RelativeLocation"]).toEqual([0, 0, 45]);
  expect(settings["Motion.Pivot"]).toEqual([-30, 0, -5]);
  const motion = behaviors.MovingPart.make(chest, settings, () => lid);
  motion.act(new Vector3());
  motion.step(5, null);
  const [part] = motion.parts().Part;
  const hinge = lid.min.clone().multiply(part.scale).applyQuaternion(part.turn).add(part.at);
  expect(hinge.distanceTo(new Vector3(-30, -50, 40))).toBeLessThan(0.001);
});

test("align: center a rotated door by its bounds and keep its hinge on the side", () => {
  const door = named("BP_Door");
  const values = {
    ...defaultValues(door),
    "Part.RelativeRotation": [0, 0, 90] as [number, number, number],
  };
  const panel = new Box3(new Vector3(0, -2, 0), new Vector3(100, 2, 200));
  const aligned = snapPart(values, CUBE, panel, false);
  const [part] = behaviors.MovingPart.make(door, aligned, () => panel).parts().Part;
  expect(
    panel.getCenter(new Vector3()).applyQuaternion(part.turn).add(part.at).length(),
  ).toBeLessThan(0.001);
  expect((aligned["Motion.Pivot"] as number[])[1]).toBeCloseTo(0);
});
