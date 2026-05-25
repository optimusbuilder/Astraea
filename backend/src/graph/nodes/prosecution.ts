import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { GOOGLE_GENAI_MODEL, contentToPlainText } from "../../llm";
import type { TrialPhase } from "../state";

const DIRECT_MAX_TURNS = 4;
const REDIRECT_MAX_TURNS = 3;

interface PhaseContext {
  caseSummary: string;
  trialPhase: TrialPhase;
  turnNumber: number;
  priorExchanges: Array<{ question: string; answer: string }>;
  witnessComposure: number;
}

function maxTurnsForPhase(phase: TrialPhase): number {
  return phase === "direct" ? DIRECT_MAX_TURNS : REDIRECT_MAX_TURNS;
}

function buildPriorTranscript(
  exchanges: Array<{ question: string; answer: string }>
): string {
  if (exchanges.length === 0) return "";
  return exchanges
    .map((e, i) => `Q${i + 1}: ${e.question}\nA${i + 1}: ${e.answer}`)
    .join("\n\n");
}

/**
 * Phase 1: Generate ONLY the prosecution question.
 * Returns immediately so the frontend can start TTS while the witness answer generates.
 */
export async function generateProsecutionQuestion(
  opts: PhaseContext
): Promise<{ question: string; phaseComplete: boolean }> {
  const { caseSummary, trialPhase, turnNumber, priorExchanges } = opts;
  const llm = new ChatGoogleGenerativeAI({
    model: GOOGLE_GENAI_MODEL,
    temperature: 0.4,
  });

  const maxTurns = maxTurnsForPhase(trialPhase);
  const isLastTurn = turnNumber >= maxTurns;
  const priorTranscript = buildPriorTranscript(priorExchanges);

  const phaseDescription =
    trialPhase === "direct"
      ? `You are conducting DIRECT EXAMINATION of your own witness. Your goal is to establish the prosecution's case through the witness's testimony. Ask open-ended, non-leading questions that let the witness tell their story. Build the narrative step by step.`
      : `You are conducting REDIRECT EXAMINATION after the defense's cross-examination damaged your witness's credibility. Your goal is to rehabilitate the witness by letting them clarify and explain apparent contradictions. Ask gentle, supportive questions that let the witness recover.`;

  const prompt = `You are the prosecuting attorney in a criminal trial.
${phaseDescription}

CASE CONTEXT:
${caseSummary}

${priorTranscript ? `PRIOR EXCHANGES IN THIS PHASE:\n${priorTranscript}\n` : ""}
This is question ${turnNumber} of ${maxTurns} in your ${trialPhase} examination.
${isLastTurn ? "This is your FINAL question. Make it count — wrap up this phase." : ""}

Generate ONLY your next question. One question, 1-2 sentences maximum. Do not include labels or prefixes.`;

  const result = await llm.invoke([{ role: "user", content: prompt }]);
  const question = contentToPlainText(result.content).trim();

  console.log(
    `📋 [Prosecution] ${trialPhase} Q${turnNumber}/${maxTurns} generated | last=${isLastTurn}`
  );

  return { question, phaseComplete: isLastTurn };
}

/**
 * Phase 2: Generate the witness answer given the prosecution's question.
 * Called separately so the frontend can overlap TTS playback of the question.
 */
export async function generateWitnessAnswer(
  opts: PhaseContext & { prosecutionQuestion: string }
): Promise<string> {
  const {
    caseSummary,
    trialPhase,
    priorExchanges,
    witnessComposure,
    prosecutionQuestion,
  } = opts;
  const llm = new ChatGoogleGenerativeAI({
    model: GOOGLE_GENAI_MODEL,
    temperature: 0.4,
  });

  const priorTranscript = buildPriorTranscript(priorExchanges);

  const prompt = `You are a witness testifying in a criminal trial during ${trialPhase} examination.
You are being questioned by the PROSECUTION — your own side.

CASE CONTEXT:
${caseSummary}

WITNESS COMPOSURE: ${witnessComposure}/100

${priorTranscript ? `PRIOR EXCHANGES:\n${priorTranscript}\n` : ""}

The prosecutor asks: "${prosecutionQuestion}"

${trialPhase === "direct"
    ? "Answer cooperatively and tell your story. You are being questioned by friendly counsel. Be clear, confident, and tell the version of events that supports the prosecution. Keep answers to 2-3 sentences."
    : "The defense just cross-examined you and may have damaged your credibility. Clarify your position, explain any apparent contradictions, and reassert your original account. Be composed but genuine. 2-3 sentences."}

Respond ONLY with your spoken answer. No labels, no actions, no narration.`;

  const result = await llm.invoke([{ role: "user", content: prompt }]);
  const answer = contentToPlainText(result.content).trim();

  console.log(`📋 [Witness] Answer generated for ${trialPhase} exam`);

  return answer;
}

/**
 * Legacy: Generate both question + answer in one call.
 * Kept for backwards compatibility but the split endpoints are preferred.
 */
export async function generateProsecutionExchange(
  opts: PhaseContext
): Promise<{ prosecutionQuestion: string; witnessAnswer: string; phaseComplete: boolean }> {
  const { question, phaseComplete } = await generateProsecutionQuestion(opts);
  const witnessAnswer = await generateWitnessAnswer({
    ...opts,
    prosecutionQuestion: question,
  });
  return { prosecutionQuestion: question, witnessAnswer, phaseComplete };
}
