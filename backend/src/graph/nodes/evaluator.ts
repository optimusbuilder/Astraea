import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import { TrialState, Hint } from "../state";
import { GOOGLE_GENAI_MODEL, contentToPlainText } from "../../llm";
import { retrieveRules, formatRulesForPrompt } from "../../rag";

/**
 * Zod schema for structured evaluator output.
 */
const evaluatorSchema = z.object({
  hasHint: z.boolean().describe("Whether the last exchange warrants a hint"),
  hint: z
    .object({
      type: z
        .enum([
          "missed_objection",
          "procedural_error",
          "impeachment_opportunity",
          "strategic_tip",
        ])
        .describe("Category of the hint"),
      text: z
        .string()
        .describe("Brief, actionable hint text (max 15 words)"),
      rule: z
        .string()
        .optional()
        .describe("FRE rule citation if applicable, e.g. FRE 802"),
      severity: z
        .enum(["info", "warning", "critical"])
        .describe("How urgent this hint is"),
    })
    .optional()
    .describe("The hint object, present only if hasHint is true"),
  scoreAdjustment: z
    .number()
    .describe(
      "Points to add/subtract from running score (-10 to +10). Positive = student did well."
    ),
  composureAdjustment: z
    .number()
    .describe(
      "Points to adjust witness composure (-25 to +5). Negative = student is pressuring witness."
    ),
  difficultyAdjustment: z
    .number()
    .describe(
      "How to adjust difficulty (-0.5 to +0.5). Positive = student is performing well, increase challenge."
    ),
});

const EVALUATOR_SYSTEM_PROMPT = `You are a Federal Rules of Evidence expert silently evaluating a law student's courtroom cross-examination performance. You are NOT a participant — you are an invisible coach.

After each exchange, analyze the student's last question and the witness/judge response. Check for:

1. **Missed Objection Opportunities** — Did the opposing counsel or witness say something objectionable (hearsay FRE 801-807, speculation, lack of foundation FRE 901, character evidence FRE 404) that the student failed to object to?

2. **Procedural Errors** — Did the student ask a leading question on direct examination (FRE 611c)? Did they fail to lay foundation before introducing evidence (FRE 901)?

3. **Impeachment Opportunities** — Did the witness say something that contradicts facts in the case file? This is a chance to impeach under FRE 613.

4. **Strategic Tips** — Is the student going down a productive line of questioning? Should they pivot?

SCORING RULES:
- Good question that advances the case: +3 to +5 points
- Correct objection: +5 to +8 points
- Missed obvious objection: -3 to -5 points
- Procedural error: -2 to -4 points
- Neutral/generic question: 0 points

COMPOSURE RULES (witness composure):
- Generic question: 0 (no change)
- Question near a sensitive area: -3 to -8
- Direct hit on a pressure point or contradiction: -10 to -25
- Student backs off or asks irrelevant question: +3 to +5 recovery

DIFFICULTY RULES:
- Student performing consistently well: +0.25 to +0.5
- Student struggling with basics: -0.25 to -0.5
- Average performance: 0

If nothing notable happened, set hasHint to false with 0 adjustments.
Be concise in hints — they appear as earpiece whispers during trial.`;

/**
 * Evaluator node — runs after every agent response.
 * Produces hints, adjusts score, composure, and difficulty.
 * Does NOT add messages to the transcript.
 */
export async function evaluatorNode(
  state: TrialState
): Promise<Partial<TrialState>> {
  const llm = new ChatGoogleGenerativeAI({ model: GOOGLE_GENAI_MODEL });

  const recentMessages = state.messages.slice(-6);
  const transcript = recentMessages
    .map((m) => {
      const role = m.getType() === "human" ? "STUDENT" : (m.name || "AI");
      return `[${role}]: ${contentToPlainText(m.content)}`;
    })
    .join("\n");

  // Retrieve relevant FRE rules in parallel with prompt assembly (~50-100ms)
  const lastStudentMsg = recentMessages.filter(m => m.getType() === "human").pop();
  const queryText = lastStudentMsg ? contentToPlainText(lastStudentMsg.content) : transcript.slice(-200);
  const rules = await retrieveRules(queryText, 3);
  const rulesSection = formatRulesForPrompt(rules);

  if (rules.length > 0) {
    console.log(`📖 [Evaluator] Retrieved ${rules.length} rules: ${rules.map(r => r.rule).join(", ")}`);
  }

  const prompt = `${EVALUATOR_SYSTEM_PROMPT}

CASE CONTEXT:
${state.caseSummary}
${rulesSection}

CURRENT STUDENT SCORE: ${state.runningScore}/100
CURRENT WITNESS COMPOSURE: ${state.witnessComposure}/100
CURRENT DIFFICULTY: ${state.difficulty}/5

RECENT TRANSCRIPT:
${transcript}

Analyze the student's LAST question and the response. Use the retrieved FRE rules to identify missed opportunities. Produce your evaluation.`;

  const MAX_RETRIES = 2;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`🧠 [Evaluator] Analyzing exchange (attempt ${attempt})...`);

      const structured = llm.withStructuredOutput(evaluatorSchema);
      const result = await structured.invoke(prompt);

      const newScore = Math.max(0, Math.min(100, state.runningScore + result.scoreAdjustment));
      const newComposure = Math.max(0, Math.min(100, state.witnessComposure + result.composureAdjustment));
      const newDifficulty = Math.max(1, Math.min(5, state.difficulty + result.difficultyAdjustment));

      const hints: Hint[] = [];
      if (result.hasHint && result.hint) {
        const hint: Hint = {
          type: result.hint.type,
          text: result.hint.text,
          rule: result.hint.rule,
          severity: result.hint.severity,
        };
        hints.push(hint);
        console.log(
          `💡 [Evaluator] Hint: "${hint.text}" (${hint.severity}) | Score: ${newScore} | Composure: ${newComposure}`
        );
      } else {
        console.log(
          `🧠 [Evaluator] No hint needed | Score: ${newScore} | Composure: ${newComposure}`
        );
      }

      return {
        hints,
        runningScore: newScore,
        witnessComposure: newComposure,
        difficulty: newDifficulty,
      };
    } catch (error) {
      console.error(`[Evaluator] Attempt ${attempt} failed:`, error);
      if (attempt === MAX_RETRIES) {
        console.warn("[Evaluator] All retries exhausted, returning neutral result");
        return {
          hints: [],
          runningScore: state.runningScore,
          witnessComposure: state.witnessComposure,
          difficulty: state.difficulty,
        };
      }
    }
  }

  return {
    hints: [],
    runningScore: state.runningScore,
    witnessComposure: state.witnessComposure,
    difficulty: state.difficulty,
  };
}
