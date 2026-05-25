import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AIMessage } from "@langchain/core/messages";
import { z } from "zod";
import { TrialState } from "../state";
import { GOOGLE_GENAI_MODEL, contentToPlainText } from "../../llm";
import { retrieveRules, formatRulesForPrompt } from "../../rag";

const rulingSchema = z.object({
  ruling: z
    .enum(["sustained", "overruled"])
    .describe("The judge's ruling on the objection"),
  explanation: z
    .string()
    .describe("Brief 1-sentence legal reasoning for the ruling"),
  ruleCited: z
    .string()
    .describe("The specific Federal Rules of Evidence rule applied, e.g. 'FRE 802'"),
  whatWouldWork: z
    .string()
    .optional()
    .describe("If overruled: what objection ground WOULD have worked here, if any. If sustained: omit."),
});

export const judgeNode = async (state: TrialState): Promise<Partial<TrialState>> => {
  console.log("⚖️ [Judge] Ruling on objection...");
  const llm = new ChatGoogleGenerativeAI({
    model: GOOGLE_GENAI_MODEL,
    temperature: 0.3,
  });

  const recentMessages = state.messages.slice(-8);
  const transcript = recentMessages
    .map((m) => {
      const role = m.getType() === "human" ? "DEFENSE COUNSEL" : (m.name || "UNKNOWN");
      return `[${role.toUpperCase()}]: ${contentToPlainText(m.content)}`;
    })
    .join("\n");

  // Extract the objection text for targeted retrieval
  const lastHuman = recentMessages.filter(m => m.getType() === "human").pop();
  const objectionText = lastHuman ? contentToPlainText(lastHuman.content) : "objection";

  // Retrieve relevant FRE rules IN PARALLEL with LLM setup (~50-100ms, overlaps with prompt prep)
  const rulesPromise = retrieveRules(objectionText, 4);

  const rules = await rulesPromise;
  const rulesSection = formatRulesForPrompt(rules);

  if (rules.length > 0) {
    console.log(`📖 [Judge] Retrieved ${rules.length} rules: ${rules.map(r => r.rule).join(", ")}`);
  }

  const prompt = `You are the presiding Judge in this criminal trial.
An objection has just been raised (either by the defense counsel or opposing counsel).

CASE CONTEXT:
${state.caseSummary}
${rulesSection}

RECENT TRANSCRIPT:
${transcript}

Review the objection and determine if it is valid based on the Federal Rules of Evidence.
You MUST cite the specific FRE rule number in your ruling.
If the objection is overruled, briefly note what objection ground (if any) WOULD have been valid.
Provide your ruling (sustained or overruled) and a brief 1-sentence legal reason.`;

  try {
    const structured = llm.withStructuredOutput(rulingSchema);
    const result = await structured.invoke(prompt);

    const rulingWord = result.ruling === "sustained" ? "Sustained" : "Overruled";
    const rulingText = `${rulingWord}. ${result.explanation} (${result.ruleCited})`;

    console.log(`⚖️ [Judge] Ruling: ${rulingWord} — ${result.ruleCited}`);

    return {
      messages: [new AIMessage({ content: rulingText, name: "judge" })],
      activeCharacter: "judge",
      pendingObjection: false,
      lastObjectionReason: null,
      systemFeedback: JSON.stringify({
        ruling: result.ruling,
        ruleCited: result.ruleCited,
        explanation: result.explanation,
        whatWouldWork: result.whatWouldWork || null,
        retrievedRules: rules.map(r => r.rule),
      }),
    };
  } catch (error) {
    console.error("[Judge] Structured output failed, using fallback:", error);

    const fallbackResult = await llm.invoke([
      {
        role: "system",
        content: `You are a judge. Rule on the objection. Start your response with either "Sustained." or "Overruled." followed by a brief reason and cite the specific FRE rule.`,
      },
      { role: "user", content: transcript },
    ]);

    const rulingText = contentToPlainText(fallbackResult.content);
    const isSustained = /^sustained/i.test(rulingText.trim());

    return {
      messages: [new AIMessage({ content: rulingText, name: "judge" })],
      activeCharacter: "judge",
      pendingObjection: false,
      lastObjectionReason: null,
      systemFeedback: JSON.stringify({
        ruling: isSustained ? "sustained" : "overruled",
        ruleCited: "FRE (unstructured)",
        explanation: rulingText,
        whatWouldWork: null,
        retrievedRules: rules.map(r => r.rule),
      }),
    };
  }
};
