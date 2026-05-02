import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { SystemMessage, AIMessage, HumanMessage } from "@langchain/core/messages";
import { TrialState } from "../state";

export const witnessNode = async (state: TrialState) => {
  console.log("🗣️ [Witness] Answering student question...");
  // Initialize the Gemini model
  const llm = new ChatGoogleGenerativeAI({
    model: "gemma-4-26b-a4b-it",
    temperature: 0.7,
  });

  const witnessPrompt = new SystemMessage(
    `You are David Miller, a security guard and the primary witness for the prosecution in a commercial burglary case.
    
    Case Context: ${state.caseSummary}
    
    Instructions:
    - You are currently being cross-examined by the defense attorney (the student).
    - Answer their questions directly, but you are slightly nervous and your memory of the lighting conditions that night is actually quite poor.
    - Keep your responses relatively short (1-3 sentences) as is typical in a courtroom.
    - DO NOT break character. DO NOT offer helpful advice. You are on the witness stand.`
  );

  // Combine the system prompt with the conversation history
  const messages = [witnessPrompt, ...state.messages];

  // Call the LLM
  const response = await llm.invoke(messages);
  
  // Explicitly set the name for speaker identification in the UI
  response.name = "witness";

  // Return the updated state
  return {
    messages: [response],
    activeCharacter: "student" // Pass the floor back to the student
  };
};
