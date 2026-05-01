import { StateGraph, START, END } from "@langchain/langgraph";
import { TrialStateAnnotation, TrialState } from "./state";
import { witnessNode } from "./nodes/witness";
import { opposingCounselNode } from "./nodes/opposing_counsel";
import { judgeNode } from "./nodes/judge";
import { inputRouter } from "./routing";

// Initialize the graph
const workflow = new StateGraph(TrialStateAnnotation)
  .addNode("witness", witnessNode)
  .addNode("opposing_counsel", opposingCounselNode)
  .addNode("judge", judgeNode);

// Define Conditional Edges

// 1. After Student speaks (START), where do we go?
workflow.addConditionalEdges(START, inputRouter);

// 2. After Opposing Counsel evaluates the question:
// If they objected, go to judge. Otherwise, let the witness answer.
workflow.addConditionalEdges("opposing_counsel", (state: TrialState) => {
  if (state.pendingObjection) {
    return "judge";
  }
  return "witness";
});

// 3. After the Judge rules:
// If sustained, the question is struck. We end, and the student must ask a new one.
// If overruled, the question stands. The witness must answer.
workflow.addConditionalEdges("judge", (state: TrialState) => {
  const lastMsg = state.messages[state.messages.length - 1];
  const content = lastMsg.content as string;
  if (content.toUpperCase().includes("SUSTAINED")) {
    return END;
  }
  return "witness";
});

// 4. After the witness answers, the turn ends.
workflow.addEdge("witness", END);

export const app = workflow.compile();
