import { Pinecone } from "@pinecone-database/pinecone";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import path from "path";
import fs from "fs";

// ── Types ───────────────────────────────────────────────────────────
export interface FRERule {
  id: string;
  rule: string;
  title: string;
  text: string;
  category: string;
  keywords: string[];
}

export interface RetrievedRule {
  rule: string;
  title: string;
  text: string;
  score: number;
}

// ── Singleton clients ───────────────────────────────────────────────
let pinecone: Pinecone | null = null;
let embeddings: GoogleGenerativeAIEmbeddings | null = null;

const INDEX_NAME = process.env.PINECONE_INDEX || "astraea-fre";
const NAMESPACE = "fre-rules";

function getPinecone(): Pinecone {
  if (!pinecone) {
    const apiKey = process.env.PINECONE_API_KEY;
    if (!apiKey) throw new Error("PINECONE_API_KEY not set");
    pinecone = new Pinecone({ apiKey });
  }
  return pinecone;
}

function getEmbeddings(): GoogleGenerativeAIEmbeddings {
  if (!embeddings) {
    embeddings = new GoogleGenerativeAIEmbeddings({
      model: "text-embedding-004",
    });
  }
  return embeddings;
}

export function isRagConfigured(): boolean {
  return Boolean(process.env.PINECONE_API_KEY && process.env.GOOGLE_API_KEY);
}

// ── Index host cache ────────────────────────────────────────────────
let indexHostCache: string | null = null;

async function getIndexHost(): Promise<string> {
  if (indexHostCache) return indexHostCache;
  const pc = getPinecone();
  const desc = await pc.describeIndex(INDEX_NAME);
  indexHostCache = desc.host;
  return indexHostCache;
}

// ── Indexing (one-time) ─────────────────────────────────────────────

/**
 * Load FRE rules from the JSON file, embed them, and upsert into Pinecone.
 * Safe to run repeatedly — Pinecone upserts are idempotent.
 */
export async function indexFRERules(): Promise<number> {
  const rulesPath = path.resolve(__dirname, "../data/fre-rules.json");
  const raw = fs.readFileSync(rulesPath, "utf-8");
  const rules: FRERule[] = JSON.parse(raw);

  const pc = getPinecone();
  const emb = getEmbeddings();
  const host = await getIndexHost();
  const index = pc.index(INDEX_NAME);

  // Build text for embedding: combine rule id, title, and full text
  const texts = rules.map(
    (r) => `${r.rule} — ${r.title}\n${r.text}\nKeywords: ${r.keywords.join(", ")}`
  );

  console.log(`📚 Embedding ${rules.length} FRE rules...`);
  const vectors = await emb.embedDocuments(texts);

  // Upsert in batches of 50
  const BATCH = 50;
  for (let i = 0; i < rules.length; i += BATCH) {
    const records = rules.slice(i, i + BATCH).map((rule, j) => ({
      id: rule.id,
      values: vectors[i + j],
      metadata: {
        rule: rule.rule,
        title: rule.title,
        text: rule.text,
        category: rule.category,
        keywords: rule.keywords.join(","),
      },
    }));
    await index.upsert({ records, namespace: NAMESPACE });
  }

  console.log(`✅ Indexed ${rules.length} FRE rules into Pinecone (${INDEX_NAME}/${NAMESPACE}) host=${host}`);
  return rules.length;
}

// ── Querying (~50-100ms) ────────────────────────────────────────────

/**
 * Retrieve the top-K most relevant FRE rules for a given query.
 * Designed to run in parallel with prompt construction via Promise.all.
 *
 * Returns an empty array if Pinecone is not configured (graceful degradation).
 */
export async function retrieveRules(
  query: string,
  topK: number = 3
): Promise<RetrievedRule[]> {
  if (!isRagConfigured()) return [];

  try {
    const pc = getPinecone();
    const emb = getEmbeddings();
    const index = pc.index(INDEX_NAME);

    const queryVector = await emb.embedQuery(query);

    const results = await index.query({
      vector: queryVector,
      topK,
      includeMetadata: true,
      namespace: NAMESPACE,
    });

    return (results.matches || [])
      .filter((m) => (m.score ?? 0) > 0.3)
      .map((m) => ({
        rule: String(m.metadata?.rule || ""),
        title: String(m.metadata?.title || ""),
        text: String(m.metadata?.text || ""),
        score: m.score ?? 0,
      }));
  } catch (error) {
    console.warn("⚠️ RAG retrieval failed (falling back to no context):", error);
    return [];
  }
}

/**
 * Format retrieved rules into a prompt section.
 * Returns empty string if no rules were retrieved.
 */
export function formatRulesForPrompt(rules: RetrievedRule[]): string {
  if (rules.length === 0) return "";

  const rulesText = rules
    .map((r, i) => `${i + 1}. ${r.rule} — ${r.title}\n   ${r.text}`)
    .join("\n\n");

  return `\nRELEVANT FEDERAL RULES OF EVIDENCE:\n${rulesText}\n\nYou MUST cite specific rules from the above when making your determination.`;
}
