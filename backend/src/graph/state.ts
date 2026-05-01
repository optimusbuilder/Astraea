import { BaseMessage } from "@langchain/core/messages";
import { Annotation } from "@langchain/langgraph";

// Define the state schema for our LangGraph courtroom simulation
export const TrialStateAnnotation = Annotation.Root({
  // The full transcript of the conversation
  messages: Annotation<BaseMessage[]>({
    reducer: (left, right) => left.concat(right),
    default: () => [],
  }),
  
  // Who is currently speaking/expected to speak next
  activeCharacter: Annotation<"student" | "witness" | "judge" | "opposing_counsel">({
    reducer: (left, right) => right,
    default: () => "student",
  }),

  // Objection tracking
  pendingObjection: Annotation<boolean>({
    reducer: (left, right) => right,
    default: () => false,
  }),
  lastObjectionReason: Annotation<string | null>({
    reducer: (left, right) => right,
    default: () => null,
  }),

  // Background context for the LLM
  caseSummary: Annotation<string>({
    reducer: (left, right) => right,
    default: () => "The defendant, Marcus Reynolds, is charged with commercial burglary. The primary witness is a security guard, David Miller, who claims he saw the defendant at the scene.",
  }),

  // Any feedback or evaluation from the judge/system
  systemFeedback: Annotation<string | null>({
    reducer: (left, right) => right,
    default: () => null,
  })
});

export type TrialState = typeof TrialStateAnnotation.State;
