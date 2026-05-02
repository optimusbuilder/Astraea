import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import dotenv from "dotenv";
dotenv.config({ path: "../.env" });

const caseSchema = z.object({
  title: z.string(),
  defendant: z.string(),
  charges: z.array(z.string()),
  witness: z.object({
    name: z.string(),
    role: z.string(),
    hiddenMotive: z.string()
  }),
  summary: z.string(),
  policeReport: z.string()
});

async function test() {
  try {
    const llm = new ChatGoogleGenerativeAI({
      model: "gemma-4-26b-a4b-it",
    });
    console.log("Invoking complex structured...");
    const res = await llm.withStructuredOutput(caseSchema).invoke("Generate a robbery case.");
    console.log("Result:", res);
  } catch (e) {
    console.error("Error:", e);
  }
}
test();
