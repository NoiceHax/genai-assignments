import { createStatelessMemory } from "./stateless.js";
import { createArrayMemory } from "./array.js";
import { createMapMemory } from "./map.js";

const factories = { stateless: createStatelessMemory, array: createArrayMemory, map: createMapMemory };

export function createMemory(mode = "map") {
  const factory = factories[mode];
  if (!factory) throw new Error(`MEMORY_MODE must be one of: ${Object.keys(factories).join(", ")}`);
  return factory();
}
