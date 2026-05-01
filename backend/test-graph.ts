import { HumanMessage } from "@langchain/core/messages";
import { app } from "./src/graph";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function runTest() {
  console.log("=== STARTING GRAPH TEST ===");
  
  // Test 1: A normal question
  console.log("\n[Student]: What time did you arrive at work?");
  let state = await app.invoke({
    messages: [new HumanMessage("What time did you arrive at work?")],
    activeCharacter: "student"
  });
  
  // Print the resulting messages
  state.messages.slice(1).forEach((msg: any) => {
    console.log(`[${msg.name}]: ${msg.content}`);
  });

  console.log("\n------------------\n");

  // Test 2: An objectionable question (Leading on direct)
  console.log("[Student]: You saw the defendant break the window, didn't you?");
  state = await app.invoke({
    messages: [
      ...state.messages,
      new HumanMessage("You saw the defendant break the window, didn't you?")
    ],
    activeCharacter: "student"
  });

  state.messages.slice(3).forEach((msg: any) => {
    console.log(`[${msg.name}]: ${msg.content}`);
  });

}

runTest().catch(console.error);
