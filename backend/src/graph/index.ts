import { StateGraph, START, END } from "@langchain/langgraph";
import { TrialStateAnnotation, TrialState } from "./state";
import { witnessNode } from "./nodes/witness";
import { opposingCounselNode } from "./nodes/opposing_counsel";
import { judgeNode } from "./nodes/judge";
import { evaluatorNode } from "./nodes/evaluator";
import { inputRouter } from "./routing";

const workflow = new StateGraph(TrialStateAnnotation)
  .addNode("witness", witnessNode)
  .addNode("opposing_counsel", opposingCounselNode)
  .addNode("judge", judgeNode)
  .addNode("evaluator", evaluatorNode);

// 1. After Student speaks (START), classify intent
workflow.addConditionalEdges(START, inputRouter);

// 2. After Opposing Counsel: objected → judge, otherwise → witness
workflow.addConditionalEdges("opposing_counsel", (state: TrialState) => {
  return state.pendingObjection ? "judge" : "witness";
});

// 3. After Judge rules: parse structured ruling from systemFeedback
workflow.addConditionalEdges("judge", (state: TrialState) => {
  try {
    const feedback = JSON.parse(state.systemFeedback || "{}");
    if (feedback.ruling === "sustained") return "evaluator";
  } catch {
    if (state.systemFeedback === "sustained") return "evaluator";
  }
  return "witness";
});

// 4. Witness → evaluator
workflow.addEdge("witness", "evaluator");

// 5. Evaluator → end
workflow.addEdge("evaluator", END);

export const app = workflow.compile();
