import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { createLlm } from "./services/llm.service.js";

const port = Number(process.env.PORT) || 8103;
try {
  const llm = createLlm();
  await connectDB();
  createApp({ llm, trace: process.env.TRACE === "1" }).listen(port, () =>
    console.log(`Tutor API (MongoDB memory) listening on ${port}`),
  );
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}
