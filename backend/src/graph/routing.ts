import { TrialState } from "./state";
import { contentToPlainText } from "../llm";

/**
 * Fast keyword-based intent classifier. No LLM call needed.
 * Objection patterns are distinctive enough for regex matching.
 */
const OBJECTION_PATTERN =
  /\bobjection\b|\bi\s+object\b|\bmove\s+to\s+strike\b|\bstrike\s+that\b/i;

export const inputRouter = (state: TrialState): string => {
  const lastMessage = state.messages[state.messages.length - 1];
  const studentText = contentToPlainText(lastMessage.content);

  if (OBJECTION_PATTERN.test(studentText)) {
    console.log("🔍 [Router] Detected OBJECTION (keyword match)");
    return "judge";
  }

  console.log("🔍 [Router] Routing as QUESTION → opposing counsel");
  return "opposing_counsel";
};
