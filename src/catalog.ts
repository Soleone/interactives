import catalog from "./catalog.json" with { type: "json" };
import type { Interactive } from "./settings.ts";

/** Every Blueprint of the plugin with its settings, as Unreal exported it. */
export const interactives = catalog.assets.flatMap(({ metadata }) =>
  "interactive" in metadata ? [metadata.interactive as unknown as Interactive] : [],
);
