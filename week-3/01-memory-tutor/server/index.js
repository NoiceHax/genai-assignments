import "dotenv/config";
import { createApp } from "./app.js";
import { createLlm } from "./services/llm.service.js";
import { createMemory } from "./services/memory/index.js";

const port = Number(process.env.PORT) || 8101;
try {
  const memory = createMemory(process.env.MEMORY_MODE || "map");
  const app = createApp({ llm: createLlm(), memory, trace: process.env.TRACE === "1" });
  app.listen(port, () => console.log(`Tutor API (${memory.mode} memory) listening on ${port}`));
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}
