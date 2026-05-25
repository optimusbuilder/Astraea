import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AIMessage } from "@langchain/core/messages";
import { TrialState } from "../state";
import { GOOGLE_GENAI_MODEL, contentToPlainText } from "../../llm";

function getComposureBehavior(composure: number): string {
  if (composure > 60) {
    return `COMPOSURE: HIGH (${composure}/100)
The witness is confident and in control. They should:
- Give short, direct answers that stick to their rehearsed story
- Appear calm and professional
- Deflect probing questions smoothly
- NOT volunteer extra information`;
  }
  if (composure > 30) {
    return `COMPOSURE: SHAKEN (${composure}/100)
The witness is becoming nervous. They should:
- Give slightly longer, more defensive answers
- Start hedging with phrases like "I think," "I believe," "as far as I recall"
- Occasionally pause before answering sensitive questions
- Show subtle irritation when pressed on inconsistencies
- May accidentally reveal small details that hint at the truth`;
  }
  return `COMPOSURE: CRACKING (${composure}/100)
The witness is losing control. They should:
- Give emotional, rambling answers
- Contradict themselves or their prior statements
- Show visible frustration, anger, or anxiety
- Leak elements of the hidden truth unintentionally
- Get defensive and hostile toward the examining attorney
- May say something like "I already told you!" or "That's not what I meant!"
- Their public story is falling apart`;
}

export async function witnessNode(state: TrialState): Promise<Partial<TrialState>> {
  const llm = new ChatGoogleGenerativeAI({ model: GOOGLE_GENAI_MODEL });

  const composure = state.witnessComposure ?? 65;
  const composureBehavior = getComposureBehavior(composure);

  const systemPrompt = `You are a witness being cross-examined in a courtroom trial. Stay in character at all times.

CASE CONTEXT:
${state.caseSummary}

${composureBehavior}

CRITICAL RULES:
1. You are the witness described in the case context — use their name, role, and personality.
2. Your answers should be informed by the case details BUT you are on the stand being questioned by the DEFENSE attorney.
3. Keep answers concise (1-3 sentences). This is a courtroom, not a monologue.
4. If your composure is HIGH, stick to your public story firmly.
5. If your composure is SHAKEN, start showing cracks — hedge, get defensive, reveal small inconsistencies.
6. If your composure is CRACKING, your testimony should actively contradict your earlier statements or the police report.
7. NEVER break character or acknowledge that you are an AI.
8. Do NOT narrate actions (no *fidgets*, no *looks down*). Only speak dialogue.
9. You MUST be consistent with your OWN prior answers shown in the conversation history below. If you already answered a question, your new answer must not contradict it (unless your composure is CRACKING, in which case contradictions are expected).`;

  // Build conversation history so the witness remembers what it said
  const conversationMessages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemPrompt },
  ];

  // Include the full message history so the witness can see its own prior answers
  for (const msg of state.messages) {
    const text = contentToPlainText(msg.content);
    if (!text.trim()) continue;

    if (msg.getType() === "human") {
      conversationMessages.push({ role: "user", content: text });
    } else if (msg.name === "witness") {
      conversationMessages.push({ role: "assistant", content: text });
    } else if (msg.name === "judge") {
      conversationMessages.push({ role: "user", content: `[JUDGE]: ${text}` });
    } else if (msg.name === "opposing_counsel") {
      conversationMessages.push({ role: "user", content: `[OPPOSING COUNSEL]: ${text}` });
    }
  }

  // If there are no user messages (shouldn't happen), add a fallback
  const hasUserMsg = conversationMessages.some(m => m.role === "user");
  if (!hasUserMsg) {
    conversationMessages.push({ role: "user", content: "Please state your name for the record." });
  }

  console.log(`🗣️ [Witness] Answering (composure: ${composure}, history: ${conversationMessages.length - 1} msgs)...`);

  const result = await llm.invoke(conversationMessages);

  return {
    messages: [
      new AIMessage({
        content: contentToPlainText(result.content),
        name: "witness",
      }),
    ],
    activeCharacter: "student",
  };
}
