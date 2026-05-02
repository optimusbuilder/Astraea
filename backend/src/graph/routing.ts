import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { TrialState } from "./state";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";

export const inputRouter = async (state: TrialState): Promise<string> => {
  console.log("🔍 [Router] Classifying student intent...");
  const lastMessage = state.messages[state.messages.length - 1];
  
  // If the last message wasn't from the student, we generally route back to the student
  // However, in this prototype, the graph is invoked WHEN the student speaks.
  // So we assume the last message is from the student.
  
  const llm = new ChatGoogleGenerativeAI({
    model: "gemma-4-26b-a4b-it",
    temperature: 0, // Deterministic
  });

  const prompt = new SystemMessage(
    `You are an intent classifier for a courtroom simulator.
    Read the student's input and classify it into exactly one of these two categories:
    1. "QUESTION" (The student is asking the witness a question or making a statement to them)
    2. "OBJECTION" (The student is raising an objection to something)
    
    Return ONLY the category word.`
  );

  // Use a timeout to prevent hanging forever
  const response = await Promise.race([
    llm.invoke([prompt, new HumanMessage(lastMessage.content as string)]),
    new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 15000))
  ]) as any;

  let content = "";
  if (typeof response.content === "string") {
    content = response.content;
  } else if (Array.isArray(response.content)) {
    const textBlock = response.content.find((block: any) => block.type === "text") as any;
    content = (textBlock && typeof textBlock.text === "string") ? textBlock.text : JSON.stringify(response.content);
  }
  
  const intent = content.trim().toUpperCase();

  if (intent.includes("OBJECTION")) {
    return "judge"; // Route to judge to rule on the student's objection
  }
  
  // By default, a question goes to opposing counsel to see if THEY object
  return "opposing_counsel"; 
};
