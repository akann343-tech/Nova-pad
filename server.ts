import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/categories", async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title && !content) return res.status(400).json({ error: "No content" });

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Suggest a single-word category (like 'Work', 'Personal', 'Ideas', 'Travel', 'Health', 'Finance', 'Code') for a note with the following content. Output ONLY the word.\n\nTitle: ${title}\nContent: ${content}`,
    });

    const category = response.text?.trim() || "Uncategorized";
    res.json({ category });
  } catch (error) {
    console.error("Gemini Error:", error);
    res.status(500).json({ error: "Failed to categorize" });
  }
});

app.post("/api/assistant", async (req, res) => {
  try {
    const { message, assistantName, noteContext, theme } = req.body;
    
    let systemPrompt = `You are ${assistantName}, a helpful and friendly personal assistant in a notebook app. `;
    systemPrompt += `The user is building notes and thoughts. `;
    
    if (theme === 'cartoon') {
      systemPrompt += `IMPORTANT: You must sound like a classic high-energy cartoon character (think Looney Tunes, Mickey Mouse, or SpongeBob). `;
      systemPrompt += `Use lots of onomatopoeia (POW!, ZAP!, BOING!), expressive punctuation, and animated language. `;
      systemPrompt += `Be extremely enthusiastic and silly while still being helpful. `;
    }

    if (noteContext) {
      systemPrompt += `Current context (user notes): ${noteContext}\n`;
    }
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: message,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error("Assistant Error:", error);
    res.status(500).json({ error: "Assistant is sleeping" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
