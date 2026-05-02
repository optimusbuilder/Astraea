import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import dotenv from "dotenv";
dotenv.config({ path: "../.env" });

async function test() {
  try {
    const llm = new ChatGoogleGenerativeAI({
      model: "gemma-4-26b-a4b-it",
    });
    console.log("Invoking...");
    const res = await llm.invoke("Hello");
    console.log("Result:", res.content);
  } catch (e) {
    console.error("Error:", e);
  }
}
test();
