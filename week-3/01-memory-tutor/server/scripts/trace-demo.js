// Offline evidence: run the acceptance scenarios against each memory milestone with a stand-in model
// that only knows what it is sent, and print exactly what the model received. Synthetic data only.
// Usage: npm run trace  (writes evidence/trace.md)
import { writeFileSync } from "node:fs";
import { createApp } from "../app.js";
import { createMemory } from "../services/memory/index.js";
import { describeMessages } from "../services/tutor.service.js";
import { serve } from "../../../../shared/test/http.js";
import { recallModel } from "../test/recallModel.js";

const out = ["# Model-input trace (offline stand-in model, synthetic data)", ""];
const log = (s = "") => { out.push(s); console.log(s); };

async function run(mode, steps) {
  const llm = recallModel();
  const http = await serve(createApp({ llm, memory: createMemory(mode) }));
  log(`## Milestone: ${mode}`, );
  log("");
  for (const [method, id, prompt] of steps) {
    if (method === "DELETE") {
      const r = await http.call("DELETE", `/api/tutor/conversations/${id}`);
      log(`- **DELETE ${id}** → ${r.status}`);
      continue;
    }
    const before = llm.calls.length;
    const r = await http.call("POST", "/api/tutor/chat", { conversationId: id, prompt });
    log(`- **${id}** › "${prompt}" → ${r.status} "${r.body.response ?? r.body.error}"`);
    if (llm.calls.length > before) log(`  - model input: \`${describeMessages(llm.calls.at(-1))}\``);
  }
  log("");
  await http.close();
}

const recall = [
  ["POST", "chat-A", "My preferred language is JavaScript."],
  ["POST", "chat-B", "My preferred language is Python."],
  ["POST", "chat-A", "Which language do I prefer?"],
  ["POST", "chat-B", "Which language do I prefer?"],
];
await run("stateless", recall);
await run("array", recall);
await run("map", [
  ...recall,
  ["POST", "chat-A", "Explain the previous example again, simpler."],
  ["DELETE", "chat-A"],
  ["POST", "chat-A", "Which language do I prefer?"],
  ["POST", "chat-B", "Which language do I prefer?"],
  ["POST", "bad id!", "hello"],
  ["POST", "chat-B", "   "],
]);
writeFileSync(new URL("../evidence/trace.md", import.meta.url), out.join("\n") + "\n");
