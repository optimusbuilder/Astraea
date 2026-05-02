import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { SystemMessage, AIMessage } from "@langchain/core/messages";
import { TrialState } from "../state";

export const opposingCounselNode = async (state: TrialState) => {
  console.log("🛡️ [Opposing Counsel] Evaluating question for objections...");
  const llm = new ChatGoogleGenerativeAI({
    model: "gemma-4-26b-a4b-it",
    temperature: 0.2, // Low temp for more consistent legal evaluation
  });

  const prompt = new SystemMessage(
    `You are the opposing counsel in a criminal trial.
    The defense attorney (the student) is currently directly cross-examining your witness.
    
    Review the conversation history, specifically the last question asked by the student.
    Does it violate any Federal Rules of Evidence? (e.g., is it hearsay, irrelevant, argumentative, or badgering the witness?)
    
    If it is a perfectly fine question, respond EXACTLY with the word "PASS".
    
    If it violates a rule and you want to object, respond with "Objection, [Reason]." (e.g., "Objection, hearsay."). Keep it short and forceful.`
  );

  const messages = [prompt, ...state.messages];
  const response = await llm.invoke(messages);
  let responseText = "";
  if (typeof response.content === "string") {
    responseText = response.content;
  } else if (Array.isArray(response.content)) {
    const textBlock = response.content.find((block: any) => block.type === "text") as any;
    responseText = (textBlock && typeof textBlock.text === "string") ? textBlock.text : JSON.stringify(response.content);
  }

  if (responseText.trim().toUpperCase() === "PASS") {
    // No objection, do not add a message, just pass execution
    return {
      pendingObjection: false,
    };
  } else {
    // Raise the objection
    return {
      messages: [new AIMessage({ content: responseText, name: "opposing_counsel" })],
      activeCharacter: "opposing_counsel",
      pendingObjection: true,
      lastObjectionReason: responseText
    };
  }
};
