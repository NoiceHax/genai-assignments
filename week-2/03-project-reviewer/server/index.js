import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { createLlm } from "./services/llm.service.js";

const port = Number(process.env.PORT) || 8003;
try {
  const llm = createLlm();
  await connectDB();
  createApp({ llm }).listen(port, () => console.log("Project reviewer API listening on", port));
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}
