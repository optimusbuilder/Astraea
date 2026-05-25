import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AIMessage } from "@langchain/core/messages";
import { TrialState } from "../state";
import { GOOGLE_GENAI_MODEL, contentToPlainText } from "../../llm";

export const opposingCounselNode = async (state: TrialState) => {
  console.log("🛡️ [Opposing Counsel] Evaluating question for objections...");
  const llm = new ChatGoogleGenerativeAI({
    model: GOOGLE_GENAI_MODEL,
    temperature: 0.2,
  });

  // Only send the last few messages for context — not the entire history
  const recentMessages = state.messages.slice(-6);
  const transcript = recentMessages
    .map((m) => {
      const role = m.getType() === "human" ? "DEFENSE COUNSEL" : (m.name || "UNKNOWN");
      return `[${role.toUpperCase()}]: ${contentToPlainText(m.content)}`;
    })
    .join("\n");

  const lastHuman = [...state.messages]
    .reverse()
    .find((m) => m.getType() === "human");
  const lastQuestion = lastHuman ? contentToPlainText(lastHuman.content) : "";

  const prompt = `You are the opposing counsel (prosecutor) in a criminal trial.
The defense attorney is cross-examining your witness.

CASE CONTEXT:
${state.caseSummary}

RECENT TRANSCRIPT:
${transcript}

The defense attorney's LAST question was:
"${lastQuestion}"

Does this question violate any Federal Rules of Evidence? (e.g., hearsay, irrelevant, argumentative, badgering the witness, assumes facts not in evidence, compound question?)

If the question is acceptable, respond EXACTLY with: PASS
If you want to object, respond with: Objection, [reason]. (Keep it short and forceful, 1 sentence max.)`;

  const response = await llm.invoke([{ role: "user", content: prompt }]);
  const responseText = contentToPlainText(response.content);

  const normalized = responseText.trim().toUpperCase();
  if (normalized === "PASS" || normalized.startsWith("PASS ") || normalized.startsWith("PASS.")) {
    console.log("🛡️ [Opposing Counsel] No objection — PASS");
    return {
      pendingObjection: false,
    };
  } else {
    console.log(`🛡️ [Opposing Counsel] OBJECTION: ${responseText.substring(0, 60)}...`);
    return {
      messages: [new AIMessage({ content: responseText, name: "opposing_counsel" })],
      activeCharacter: "opposing_counsel" as const,
      pendingObjection: true,
      lastObjectionReason: responseText,
    };
  }
};
