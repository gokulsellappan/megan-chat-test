import express from "express";
import cors from "cors";
import { chatWithBot } from "./chat.js";

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.post("/api/chat", async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "Message is required" });

  try {
    const reply = await chatWithBot(message);
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ✅ Local dev only — don't run this on Vercel!
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`🚀 Chatbot server running at http://localhost:${PORT}`);
  });
}

// ✅ Export for Vercel
export default app;
