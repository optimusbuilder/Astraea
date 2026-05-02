import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { SystemMessage, AIMessage } from "@langchain/core/messages";
import { TrialState } from "../state";

export const judgeNode = async (state: TrialState) => {
  console.log("⚖️ [Judge] Ruling on objection...");
  const llm = new ChatGoogleGenerativeAI({
    model: "gemma-4-26b-a4b-it",
    temperature: 0.3,
  });

  const prompt = new SystemMessage(
    `You are the presiding Judge in this criminal trial.
    An objection has just been raised (either by the student or opposing counsel).
    
    Review the transcript. Determine if the objection is valid based on the Federal Rules of Evidence.
    
    You must respond with a ruling in this format:
    "[Sustained/Overruled]. [Brief 1-sentence legal reason]."
    
    Example: "Sustained. The question calls for hearsay."
    Example: "Overruled. Counsel has established a foundation."`
  );

  const messages = [prompt, ...state.messages];
  const response = await llm.invoke(messages);
  
  // Clear the pending objection flag since we've ruled on it
  return {
    messages: [new AIMessage({ content: response.content, name: "judge" })],
    activeCharacter: "judge",
    pendingObjection: false,
    lastObjectionReason: null
  };
};
