import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import { app as courtroomGraph } from "./graph";
import path from "path";
import { GOOGLE_GENAI_MODEL, contentToPlainText } from "./llm";
import { generateSpeech, isElevenLabsConfigured } from "./tts";
import { gradeSession } from "./grader";
import { isRagConfigured } from "./rag";
import {
  generateProsecutionQuestion,
  generateWitnessAnswer,
} from "./graph/nodes/prosecution";
import type { TrialPhase } from "./graph/state";

// Load `backend/.env` then repo root `.env` (root wins if the same key exists in both).
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env"), override: true });

// LangChain `@langchain/google-genai` reads `GOOGLE_API_KEY`; newer Google samples use `GEMINI_API_KEY`.
if (!process.env.GOOGLE_API_KEY && process.env.GEMINI_API_KEY) {
  process.env.GOOGLE_API_KEY = process.env.GEMINI_API_KEY;
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const caseSchema = z.object({
  title: z.string().describe("The title of the case, e.g., State v. Smith"),
  defendant: z.string().describe("The name of the defendant"),
  charges: z.array(z.string()).describe("List of criminal charges"),
  witness: z.object({
    name: z.string().describe("The name of the primary witness"),
    role: z.string().describe("The witness's relation to the case (e.g., Security Guard, Bystander)"),
    hiddenMotive: z.string().describe("A secret reason the witness might be lying or mistaken, unknown to the prosecution."),
    publicStory: z.string().optional().describe("What the witness claims happened — their rehearsed version of events."),
    pressurePoints: z.array(z.string()).optional().describe("3 specific questions or topics that would cause the witness to become defensive or inconsistent."),
    priorStatements: z.array(z.string()).optional().describe("2-3 things the witness said in a prior deposition or to police that contradict their current testimony.")
  }),
  summary: z.string().describe("A detailed paragraph summarizing the alleged crime and the prosecution's theory."),
  policeReport: z.string().describe("A 2-3 paragraph fictional police report outlining the arrest and initial statements.")
});

/** Map prior transcript rows from the client into LangChain messages (chronological). */
function historyToMessages(
  history: Array<{ speaker?: string; text?: string }>
): BaseMessage[] {
  const out: BaseMessage[] = [];
  for (const msg of history) {
    const text = typeof msg.text === "string" ? msg.text : "";
    if (!text.trim()) continue;
    const role = String(msg.speaker || "")
      .toLowerCase()
      .replace(/\s+/g, "_");
    if (role === "you" || role === "student") {
      out.push(new HumanMessage(text));
    } else if (role === "judge") {
      out.push(new AIMessage({ content: text, name: "judge" }));
    } else if (role === "witness") {
      out.push(new AIMessage({ content: text, name: "witness" }));
    } else if (role === "opposing" || role === "opposing_counsel") {
      out.push(new AIMessage({ content: text, name: "opposing_counsel" }));
    }
  }
  return out;
}

/** UI transcript speaker label for the last model turn */
function mapSpeakerToClient(name: string | undefined): "JUDGE" | "WITNESS" | "OPPOSING" {
  const n = (name || "").toLowerCase();
  if (n === "judge") return "JUDGE";
  if (n === "opposing_counsel") return "OPPOSING";
  return "WITNESS";
}

const FALLBACK_CASE = {
  title: "State v. Reynolds",
  defendant: "Marcus Reynolds",
  charges: ["Commercial Burglary", "Vandalism"],
  witness: {
    name: "David Miller",
    role: "Security Guard",
    hiddenMotive: "The witness was actually sleeping on the job and is lying about the lighting to protect his employment.",
    publicStory: "Miller claims he was doing his rounds at 2 AM when he saw the defendant breaking in through the rear door. He says the parking lot was well-lit and he had a clear view.",
    pressurePoints: [
      "Ask about the exact lighting conditions in the parking lot at 2 AM",
      "Ask when he last had his eyesight checked or about his distance from the door",
      "Ask about the security camera footage and why it's unavailable"
    ],
    priorStatements: [
      "In his initial police statement, Miller said he noticed the break-in at 2:45 AM, not 2:00 AM as he now claims.",
      "Miller told his supervisor the next morning that he 'heard a noise and went to check,' not that he saw anyone directly."
    ]
  },
  summary: "The defendant is accused of breaking into a tech warehouse. The prosecution's case relies heavily on the eyewitness testimony of the night guard.",
  policeReport: "Officer responded to a silent alarm at 2:00 AM. Found the defendant near the rear exit. Witness Miller identified the defendant as the individual he saw inside."
};

function stripMarkdownFences(raw: string): string {
  let s = raw.trim();
  const fence = /^```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/im;
  const m = s.match(fence);
  if (m) return m[1].trim();
  return s;
}

/** Strip Gemma / model control markers that are not valid JSON. */
function stripControlChannels(s: string): string {
  return s.replace(/<\|[^>]*\|>/g, "").trim();
}

/**
 * Extract first `{ ... }` slice with brace depth that ignores `{` / `}` inside JSON strings.
 */
function extractFirstBalancedJsonObject(s: string): string | null {
  const start = s.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (inString) {
      if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

/** Parse case JSON from free-form model output (prose, thinking, markdown fences). */
function tryParseCaseJson(text: string): unknown | null {
  const stripped = stripMarkdownFences(stripControlChannels(text.trim()));
  try {
    return JSON.parse(stripped);
  } catch {
    const slice = extractFirstBalancedJsonObject(stripped);
    if (!slice) return null;
    try {
      return JSON.parse(slice);
    } catch {
      return null;
    }
  }
}

/** Coerce common model quirks (snake_case, single charge string) before Zod. */
function normalizeCasePayload(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const o = { ...(raw as Record<string, unknown>) };

  if (o.charges !== undefined && !Array.isArray(o.charges)) {
    if (typeof o.charges === "string") o.charges = [o.charges];
  }

  if (o.witness && typeof o.witness === "object") {
    const w = { ...(o.witness as Record<string, unknown>) };
    const hidden =
      w.hiddenMotive ??
      w.hidden_motive ??
      w.secret_motive ??
      w.motive;
    if (hidden !== undefined) w.hiddenMotive = hidden;
    o.witness = w;
  }

  return o;
}

// ── Case Library Endpoints ──────────────────────────────────────────

import fs from "fs";

const CASES_DIR = path.resolve(__dirname, "../data/cases");

/** GET /api/cases — List all pre-built cases (summary info only). */
app.get("/api/cases", (_req, res) => {
  try {
    if (!fs.existsSync(CASES_DIR)) {
      return res.json([]);
    }
    const files = fs.readdirSync(CASES_DIR).filter((f) => f.endsWith(".json"));
    const cases = files.map((f) => {
      const raw = fs.readFileSync(path.join(CASES_DIR, f), "utf-8");
      const c = JSON.parse(raw);
      return {
        id: c.id,
        title: c.title,
        defendant: c.defendant,
        charges: c.charges,
        category: c.category || "Criminal Defense",
        difficulty: c.difficulty || 3,
        witnessName: c.witness?.name,
        witnessRole: c.witness?.role,
        summary: c.summary || "",
      };
    });
    res.json(cases);
  } catch (error) {
    console.error("Error loading case library:", error);
    res.json([]);
  }
});

/** GET /api/cases/:id — Full case details for a specific pre-built case. */
app.get("/api/cases/:id", (req, res) => {
  try {
    const { id } = req.params;
    const filePath = path.join(CASES_DIR, `${id}.json`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Case not found" });
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    const c = JSON.parse(raw);
    console.log(`📂 Loading case from library: ${c.title}`);
    res.json({ ...c, generationSource: "library" as const });
  } catch (error) {
    console.error("Error loading case:", error);
    res.status(500).json({ error: "Failed to load case" });
  }
});

app.get("/api/generate-case", async (req, res) => {
  const hasKey = Boolean(process.env.GOOGLE_API_KEY);
  console.log(
    `📝 /api/generate-case — model=${GOOGLE_GENAI_MODEL} apiKey=${hasKey ? "set" : "MISSING (will use template)"}`
  );

  const respondFallback = (reason: string) => {
    console.warn(`⚠️ Case generation using built-in template: ${reason}`);
    res.setHeader("X-Case-Source", "fallback");
    res.json({
      ...FALLBACK_CASE,
      generationSource: "fallback" as const,
      fallbackReason: reason,
    });
  };

  if (!hasKey) {
    return respondFallback("GOOGLE_API_KEY (or GEMINI_API_KEY) not set");
  }

  try {
    const llm = new ChatGoogleGenerativeAI({
      model: GOOGLE_GENAI_MODEL,
      temperature: 0.8,
      // Ask the API for JSON-only payloads (avoids markdown / most preamble issues).
      json: true,
      maxOutputTokens: 8192,
    });

    const prompt = `You are a master legal scenario writer. Generate a brand new, highly realistic criminal trial scenario for a mock trial simulator.

Output a single JSON object ONLY (no markdown, no commentary) with exactly these keys:
- title (string): e.g. "State v. [Name]"
- defendant (string)
- charges (array of strings): at least one charge
- witness (object):
  - name (string): full name
  - role (string): their relation to the case
  - hiddenMotive (string): a secret reason they might be lying or mistaken
  - publicStory (string): what the witness claims happened — their rehearsed testimony
  - pressurePoints (array of 3 strings): specific questions or lines of inquiry that would make the witness defensive or expose inconsistencies
  - priorStatements (array of 2-3 strings): things the witness previously told police or said in deposition that contradict their current testimony
- summary (string): one detailed paragraph about the case
- policeReport (string): two short paragraphs of fictional police narrative`;

    const response = await Promise.race([
      llm.invoke(prompt),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 60000)),
    ]) as { content: unknown };

    const textContent = contentToPlainText(response.content);
    const parsed = tryParseCaseJson(textContent);
    if (parsed === null) {
      console.error(
        "Could not parse case JSON. Excerpt:\n",
        textContent.slice(0, 1200)
      );
      return respondFallback(
        "Could not parse JSON from model output (see server log for excerpt)"
      );
    }

    const normalized = normalizeCasePayload(parsed);
    const validated = caseSchema.safeParse(normalized);
    if (!validated.success) {
      console.error("Case JSON failed schema:", validated.error.flatten());
      console.error("Raw parsed object:", JSON.stringify(parsed).slice(0, 800));
      return respondFallback(
        "Model JSON did not match expected case schema (see server log)"
      );
    }

    console.log("✅ Case generation complete (LLM):", validated.data.title);
    res.setHeader("X-Case-Source", "llm");
    res.json({ ...validated.data, generationSource: "llm" as const });
  } catch (error) {
    console.error("⚠️ LLM case generation failed:", error);
    return respondFallback(
      error instanceof Error ? error.message : "Unknown error"
    );
  }
});

/** Build caseSummary string from caseDetails object */
function buildCaseSummary(caseDetails: Record<string, unknown>): string {
  const w = caseDetails.witness as Record<string, unknown>;
  return `Case: ${caseDetails.title}
Defendant: ${caseDetails.defendant}
Charges: ${(caseDetails.charges as string[]).join(", ")}
Witness: ${w.name} (${w.role})
Witness Hidden Motive: ${w.hiddenMotive || "Unknown"}
${w.publicStory ? `Witness Public Story: ${w.publicStory}` : ""}
${(w.pressurePoints as string[] | undefined)?.length ? `Witness Pressure Points:\n${(w.pressurePoints as string[]).map((p: string, i: number) => `  ${i + 1}. ${p}`).join("\n")}` : ""}
${(w.priorStatements as string[] | undefined)?.length ? `Witness Prior Statements (contradictions):\n${(w.priorStatements as string[]).map((s: string, i: number) => `  ${i + 1}. ${s}`).join("\n")}` : ""}
Summary: ${caseDetails.summary}
Police Report: ${caseDetails.policeReport}`;
}

/**
 * POST /api/trial/question — Generate only the prosecution's next question.
 * Returns immediately so the frontend can start TTS while fetching the answer.
 */
app.post("/api/trial/question", async (req, res) => {
  try {
    const {
      caseDetails,
      trialPhase = "direct" as TrialPhase,
      turnNumber = 1,
      priorExchanges = [],
      witnessComposure = 65,
    } = req.body;

    if (!caseDetails) {
      return res.status(400).json({ error: "caseDetails is required" });
    }

    console.log(`📋 /api/trial/question — phase=${trialPhase} Q${turnNumber}`);

    const result = await generateProsecutionQuestion({
      caseSummary: buildCaseSummary(caseDetails),
      trialPhase,
      turnNumber,
      priorExchanges: Array.isArray(priorExchanges) ? priorExchanges : [],
      witnessComposure,
    });

    res.json({
      speaker: "OPPOSING",
      text: result.question,
      phaseComplete: result.phaseComplete,
      turnNumber,
    });
  } catch (error) {
    console.error("Trial question error:", error);
    res.status(500).json({ error: "Failed to generate prosecution question" });
  }
});

/**
 * POST /api/trial/answer — Generate the witness answer for a given prosecution question.
 * Called by the frontend WHILE TTS for the question is already playing.
 */
app.post("/api/trial/answer", async (req, res) => {
  try {
    const {
      caseDetails,
      trialPhase = "direct" as TrialPhase,
      turnNumber = 1,
      priorExchanges = [],
      witnessComposure = 65,
      prosecutionQuestion,
    } = req.body;

    if (!caseDetails || !prosecutionQuestion) {
      return res
        .status(400)
        .json({ error: "caseDetails and prosecutionQuestion are required" });
    }

    console.log(`📋 /api/trial/answer — phase=${trialPhase} A${turnNumber}`);

    const answer = await generateWitnessAnswer({
      caseSummary: buildCaseSummary(caseDetails),
      trialPhase,
      turnNumber,
      priorExchanges: Array.isArray(priorExchanges) ? priorExchanges : [],
      witnessComposure,
      prosecutionQuestion,
    });

    res.json({
      speaker: "WITNESS",
      text: answer,
      turnNumber,
    });
  } catch (error) {
    console.error("Trial answer error:", error);
    res.status(500).json({ error: "Failed to generate witness answer" });
  }
});

// Main simulation endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { text, history = [], caseDetails, trialPhase = "cross" } = req.body;
    console.log(`💬 [${trialPhase}] Received student message: "${text}"`);

    if (!text) {
      return res.status(400).json({ error: "Message text is required" });
    }

    let caseSummary = "No case context provided.";
    if (caseDetails) {
      const w = caseDetails.witness;
      caseSummary = `Case: ${caseDetails.title}
Defendant: ${caseDetails.defendant}
Charges: ${caseDetails.charges.join(", ")}
Witness: ${w.name} (${w.role})
Witness Hidden Motive: ${w.hiddenMotive || "Unknown"}
${w.publicStory ? `Witness Public Story: ${w.publicStory}` : ""}
${w.pressurePoints?.length ? `Witness Pressure Points:\n${w.pressurePoints.map((p: string, i: number) => `  ${i + 1}. ${p}`).join("\n")}` : ""}
${w.priorStatements?.length ? `Witness Prior Statements (contradictions):\n${w.priorStatements.map((s: string, i: number) => `  ${i + 1}. ${s}`).join("\n")}` : ""}
Summary: ${caseDetails.summary}
Police Report: ${caseDetails.policeReport}`;
    }

    const prior = historyToMessages(
      Array.isArray(history) ? history : []
    );
    const inputMessageCount = prior.length + 1;
    const messagesForGraph = [...prior, new HumanMessage(text)];

    const finalState = await courtroomGraph.invoke({
      messages: messagesForGraph,
      activeCharacter: "student",
      caseSummary: caseSummary,
    });

    // Collect ALL new AI messages added during this turn (everything after the input messages)
    const newMessages = finalState.messages.slice(inputMessageCount);
    const agentResponses = newMessages
      .filter((m: { getType: () => string }) => m.getType() !== "human")
      .map((m: { content: unknown; name?: string }) => ({
        speaker: mapSpeakerToClient(
          typeof m.name === "string" ? m.name : undefined
        ),
        text: contentToPlainText(m.content),
        timestamp: new Date().toLocaleTimeString(),
      }));

    console.log(
      `🤖 Turn produced ${agentResponses.length} response(s): ${agentResponses.map((r: { speaker: string }) => r.speaker).join(" → ")}`
    );

    const latestHint =
      finalState.hints && finalState.hints.length > 0
        ? finalState.hints[finalState.hints.length - 1]
        : null;

    // Parse structured ruling if the judge acted this turn
    let rulingDetail = null;
    if (finalState.systemFeedback) {
      try {
        rulingDetail = JSON.parse(finalState.systemFeedback);
      } catch {
        // Legacy string format — wrap it
        rulingDetail = { ruling: finalState.systemFeedback };
      }
    }

    res.json({
      speaker: agentResponses.length > 0 ? agentResponses[agentResponses.length - 1].speaker : "WITNESS",
      text: agentResponses.length > 0 ? agentResponses[agentResponses.length - 1].text : "",
      timestamp: new Date().toLocaleTimeString(),
      exchanges: agentResponses,
      hint: latestHint,
      runningScore: finalState.runningScore ?? 50,
      witnessComposure: finalState.witnessComposure ?? 65,
      difficulty: finalState.difficulty ?? 3,
      ruling: rulingDetail,
    });
  } catch (error) {
    console.error("Error processing chat:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

/**
 * POST /api/debrief — Grade a completed courtroom session.
 * Body: { transcript, caseDetails, difficulty, hints }
 * Returns: Full grading analysis with scores, annotations, and recommendations.
 */
app.post("/api/debrief", async (req, res) => {
  try {
    const { transcript, caseDetails, difficulty, hints } = req.body;

    if (!transcript || !Array.isArray(transcript) || transcript.length === 0) {
      return res.status(400).json({ error: "transcript is required" });
    }
    if (!caseDetails) {
      return res.status(400).json({ error: "caseDetails is required" });
    }

    console.log(
      `📊 /api/debrief — ${transcript.length} entries, difficulty=${difficulty}`
    );

    const result = await gradeSession({
      transcript,
      caseDetails,
      difficulty: difficulty || "ASSOCIATE",
      hints: Array.isArray(hints) ? hints : [],
    });

    // Add calculated duration from transcript timestamps
    const firstTs = transcript[0]?.timestamp || "";
    const lastTs = transcript[transcript.length - 1]?.timestamp || "";
    const duration = firstTs && lastTs ? `${firstTs} — ${lastTs}` : "N/A";

    res.json({
      ...result,
      duration,
    });
  } catch (error) {
    console.error("Debrief error:", error);
    res.status(500).json({ error: "Failed to generate debrief" });
  }
});

/**
 * POST /api/tts — Stream ElevenLabs audio for a courtroom speaker line.
 * Body: { speaker: "JUDGE"|"WITNESS"|"OPPOSING", text: string }
 * Returns: audio/mpeg stream (or 501 if ElevenLabs is not configured)
 */
app.post("/api/tts", async (req, res) => {
  const { speaker, text } = req.body;
  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "text is required" });
  }
  if (!isElevenLabsConfigured()) {
    return res.status(501).json({ error: "ElevenLabs API key not configured" });
  }

  try {
    const stream = await generateSpeech(speaker || "witness", text);
    if (!stream) {
      return res.status(500).json({ error: "TTS generation failed" });
    }
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Transfer-Encoding", "chunked");
    stream.pipe(res);
  } catch (error) {
    console.error("TTS error:", error);
    res.status(500).json({ error: "TTS generation failed" });
  }
});

/** GET — quick check that the process is up (does not call Google). */
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    model: GOOGLE_GENAI_MODEL,
    googleApiKeyConfigured: Boolean(process.env.GOOGLE_API_KEY),
    elevenLabsConfigured: isElevenLabsConfigured(),
    ragConfigured: isRagConfigured(),
  });
});

app.listen(PORT, () => {
  const keyOk = Boolean(process.env.GOOGLE_API_KEY);
  const ttsOk = isElevenLabsConfigured();
  const ragOk = isRagConfigured();
  console.log(`⚖️  First Chair Backend running on http://localhost:${PORT}`);
  console.log(
    `   Model: ${GOOGLE_GENAI_MODEL} | GOOGLE_API_KEY: ${keyOk ? "set" : "missing"} | ElevenLabs: ${ttsOk ? "set ✓" : "not set (using browser TTS)"} | RAG: ${ragOk ? "Pinecone ✓" : "not set (no rule grounding)"}`
  );
});
