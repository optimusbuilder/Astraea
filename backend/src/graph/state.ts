import { BaseMessage } from "@langchain/core/messages";
import { Annotation } from "@langchain/langgraph";

// ── Trial phase type ───────────────────────────────────────────────────
export type TrialPhase = "direct" | "cross" | "redirect" | "closing";

// ── Hint type for the evaluator agent ──────────────────────────────────
export interface Hint {
  type:
    | "missed_objection"
    | "procedural_error"
    | "impeachment_opportunity"
    | "strategic_tip";
  text: string;
  rule?: string;
  severity: "info" | "warning" | "critical";
}

// ── State schema for the LangGraph courtroom simulation ────────────────
export const TrialStateAnnotation = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (left, right) => left.concat(right),
    default: () => [],
  }),

  activeCharacter: Annotation<
    "student" | "witness" | "judge" | "opposing_counsel" | "prosecution"
  >({
    reducer: (left, right) => right,
    default: () => "student",
  }),

  pendingObjection: Annotation<boolean>({
    reducer: (left, right) => right,
    default: () => false,
  }),
  lastObjectionReason: Annotation<string | null>({
    reducer: (left, right) => right,
    default: () => null,
  }),

  caseSummary: Annotation<string>({
    reducer: (left, right) => right,
    default: () =>
      "The defendant, Marcus Reynolds, is charged with commercial burglary. The primary witness is a security guard, David Miller, who claims he saw the defendant at the scene.",
  }),

  systemFeedback: Annotation<string | null>({
    reducer: (left, right) => right,
    default: () => null,
  }),

  /** Current phase of the trial. */
  trialPhase: Annotation<TrialPhase>({
    reducer: (_, right) => right,
    default: () => "direct",
  }),

  /** Which exchange number within the current phase (1-indexed). */
  phaseTurn: Annotation<number>({
    reducer: (_, right) => right,
    default: () => 0,
  }),

  hints: Annotation<Hint[]>({
    reducer: (left, right) => left.concat(right),
    default: () => [],
  }),

  runningScore: Annotation<number>({
    reducer: (_, right) => right,
    default: () => 50,
  }),

  witnessComposure: Annotation<number>({
    reducer: (_, right) => right,
    default: () => 65,
  }),

  difficulty: Annotation<number>({
    reducer: (_, right) => right,
    default: () => 3,
  }),
});

export type TrialState = typeof TrialStateAnnotation.State;
