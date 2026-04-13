import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

// Initialize Gemini model
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
export const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

/**
 * Performs a web search using Google Custom Search API
 */
export const searchWeb = async (query) => {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const cx = process.env.GOOGLE_CX;

  if (!apiKey || !cx) {
    throw new Error(
      "Missing GOOGLE_SEARCH_API_KEY or GOOGLE_CX in environment variables."
    );
  }

  const response = await axios.get(
    "https://www.googleapis.com/customsearch/v1",
    {
      params: {
        q: query,
        key: apiKey,
        cx,
      },
    }
  );

  return response.data.items.map((item) => ({
    title: item.title,
    link: item.link,
    snippet: item.snippet,
  }));
};

/**
 * Uses Gemini with search results for enhanced answers
 */
export const askWithSearch = async (query) => {
  const results = await searchWeb(query);
  const context = results
    .map((r, i) => `${i + 1}. ${r.title}\n${r.snippet}\n${r.link}`)
    .join("\n\n");

  const prompt = `Based on the following web search results, answer the question: "${query}"\n\n${context}`;

  const result = await model.generateContent(prompt);
  return result.response.text();
};
