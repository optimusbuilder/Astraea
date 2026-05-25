/**
 * One-time script to embed and upsert FRE rules into Pinecone.
 * Run: npx ts-node src/scripts/index-rules.ts
 */
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../../.env"), override: true });

if (!process.env.GOOGLE_API_KEY && process.env.GEMINI_API_KEY) {
  process.env.GOOGLE_API_KEY = process.env.GEMINI_API_KEY;
}

import { indexFRERules } from "../rag";

async function main() {
  console.log("🚀 Starting FRE rules indexing...");
  const count = await indexFRERules();
  console.log(`✅ Done — ${count} rules indexed.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Indexing failed:", err);
  process.exit(1);
});
