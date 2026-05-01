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

// Main simulation endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { text, history = [] } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Message text is required" });
    }

    // Format the history and append the new human message
    const formattedMessages = history.map((msg: any) => {
      // Very basic formatting for the prototype
      return { role: msg.speaker, content: msg.text };
    });
    
    // In a real implementation, we'd hydrate actual Langchain message classes here
    // For now, we'll just pass the latest message
    const inputMessage = new HumanMessage(text);

    // Invoke the LangGraph workflow
    const finalState = await courtroomGraph.invoke({
      messages: [inputMessage],
      activeCharacter: "student"
    });

    // The witness's response will be the last message in the state
    const aiResponse = finalState.messages[finalState.messages.length - 1];

    res.json({
      speaker: "witness",
      text: aiResponse.content,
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
