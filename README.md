# @soleone/interactives

How the doors, gates, elevators, bridges, ropes and cloth of the Interactives Unreal plugin move, for three.js. The plugin's C++ is
the original. Each class is written once more here for the browser, and nowhere else: apps such as Supplydrop and Blockout use this
package. The tests compare every one with motion recorded in Unreal.

```ts
import { behaviors, CUBE, defaultValues, interactives, toViewer } from "@soleone/interactives";

const gate = interactives.find(({ name }) => name === "BP_Portcullis")!;
const behavior = behaviors[gate.type].make(
  gate,
  { ...defaultValues(gate), Width: 300 },
  () => CUBE,
);

behavior.act(new Vector3()); // open it
while (behavior.step(1 / 60, null)) behavior.parts(); // where each mesh is, by mesh setting
```

Places are in Unreal's axes and cm (X forward, Y right, Z up). `toViewer` turns one into a matrix in three.js's axes and meters.

`catalog.json` is the plugin's export of its Blueprints with all settings, and `recordings.json` what the tests compare with. The
plugin's `Tools/ue.sh sync` updates both.

## After a change in the plugin

1. Run `Tools/ue.sh sync` there. It exports, copies both files here and runs the tests.
2. If a class moves differently now, change its file in `src/` until the tests pass.
3. Release here (`pnpm release`), then update the package in the apps.
