import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { HumanMessage } from "@langchain/core/messages";
import { app as courtroomGraph } from "./graph";
import path from "path";

// Load environment variables from the root .env file
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const caseSchema = z.object({
  title: z.string().describe("The title of the case, e.g., State v. Smith"),
  defendant: z.string().describe("The name of the defendant"),
  charges: z.array(z.string()).describe("List of criminal charges"),
  witness: z.object({
    name: z.string().describe("The name of the primary witness"),
    role: z.string().describe("The witness's relation to the case (e.g., Security Guard, Bystander)"),
    hiddenMotive: z.string().describe("A secret reason the witness might be lying or mistaken, unknown to the prosecution.")
  }),
  summary: z.string().describe("A detailed paragraph summarizing the alleged crime and the prosecution's theory."),
  policeReport: z.string().describe("A 2-3 paragraph fictional police report outlining the arrest and initial statements.")
});

const FALLBACK_CASE = {
  title: "State v. Reynolds",
  defendant: "Marcus Reynolds",
  charges: ["Commercial Burglary", "Vandalism"],
  witness: {
    name: "David Miller",
    role: "Security Guard",
    hiddenMotive: "The witness was actually sleeping on the job and is lying about the lighting to protect his employment."
  },
  summary: "The defendant is accused of breaking into a tech warehouse. The prosecution's case relies heavily on the eyewitness testimony of the night guard.",
  policeReport: "Officer responded to a silent alarm at 2:00 AM. Found the defendant near the rear exit. Witness Miller identified the defendant as the individual he saw inside."
};

app.get("/api/generate-case", async (req, res) => {
  console.log("📝 Generating new trial case with Gemma-4...");
  try {
    const llm = new ChatGoogleGenerativeAI({
      model: "gemma-4-26b-a4b-it",
      temperature: 0.8,
    });

    const prompt = `You are a master legal scenario writer. Generate a brand new, highly realistic criminal trial scenario for a mock trial simulator. 
    
    You MUST output the result as a VALID JSON object with this exact structure:
    {
      "title": "State v. [Name]",
      "defendant": "[Name]",
      "charges": ["Charge 1", "Charge 2"],
      "witness": {
        "name": "[Name]",
        "role": "[Role]",
        "hiddenMotive": "[Secret reason they might be lying]"
      },
      "summary": "[1 paragraph summary]",
      "policeReport": "[2 paragraph police report]"
    }
    
    Return ONLY the JSON. Do not include thinking blocks or preamble.`;
    
    // Use a timeout to prevent hanging forever
    const response = await Promise.race([
      llm.invoke(prompt),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 45000))
    ]) as any;

    let textContent = "";
    if (typeof response.content === "string") {
      textContent = response.content;
    } else if (Array.isArray(response.content)) {
      const textBlock = response.content.find((b: any) => b.type === "text");
      textContent = textBlock ? textBlock.text : JSON.stringify(response.content);
    }

    // Try to extract JSON from the text
    const jsonMatch = textContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      console.log("✅ Case generation complete:", result.title);
      return res.json(result);
    }
    
    throw new Error("Failed to parse JSON from AI response");

  } catch (error) {
    console.error("⚠️ Fallback triggered:", error);
    console.log("✅ Using fallback case: State v. Reynolds");
    res.json(FALLBACK_CASE);
  }
});

// Main simulation endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { text, history = [], caseDetails } = req.body;
  console.log(`💬 Received student message: "${text}"`);

    if (!text) {
      return res.status(400).json({ error: "Message text is required" });
    }

    const formattedMessages = history.map((msg: any) => {
      return { role: msg.speaker, content: msg.text };
    });
    
    const inputMessage = new HumanMessage(text);
    
    let caseSummary = "No case context provided.";
    if (caseDetails) {
      caseSummary = `Case: ${caseDetails.title}
Defendant: ${caseDetails.defendant}
Charges: ${caseDetails.charges.join(", ")}
Witness: ${caseDetails.witness.name} (${caseDetails.witness.role})
Witness Hidden Motive: ${caseDetails.witness.hiddenMotive}
Summary: ${caseDetails.summary}
Police Report: ${caseDetails.policeReport}`;
    }

    const finalState = await courtroomGraph.invoke({
      messages: [inputMessage],
      activeCharacter: "student",
      caseSummary: caseSummary
    });

    // The AI's response will be the last message in the state
    const aiResponse = finalState.messages[finalState.messages.length - 1];
    
    // Handle the complex content format (e.g. from Gemma-4 with thinking blocks)
    let textContent = "";
    if (typeof aiResponse.content === "string") {
      textContent = aiResponse.content;
    } else if (Array.isArray(aiResponse.content)) {
      // Find the text block, ignoring thinking blocks
      const textBlock = aiResponse.content.find((block: any) => block.type === "text") as any;
      if (textBlock && typeof textBlock.text === "string") {
        textContent = textBlock.text;
      } else {
        textContent = JSON.stringify(aiResponse.content);
      }
    } else {
      textContent = String(aiResponse.content);
    }

    // The current speaker is the one who just spoke (the AI character)
    // Wait, the nodes set activeCharacter back to 'student' after they speak, 
    // or they set it to themselves. Let's use the name of the message if available.
    const speaker = aiResponse.name || "witness";
    console.log(`🤖 AI Response [${speaker}]: "${textContent.substring(0, 50)}..."`);

    res.json({
      speaker: speaker,
      text: textContent,
      timestamp: new Date().toLocaleTimeString()
    });

  } catch (error) {
    console.error("Error processing chat:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`⚖️  First Chair Backend running on http://localhost:${PORT}`);
});
