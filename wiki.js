import { model } from "./geminiClient.js"; // From your existing code
import fetch from "node-fetch"; // Or global fetch if in browser

// 1. Get a Wikipedia-compatible title from Gemini
async function getWikipediaTitleFromInput(input) {
  const prompt = `Extract the most likely Wikipedia article title from this input:\n"${input}"\nReturn only the title.`;
  const result = await model.generateContent(prompt);
  const title = result.response.text().trim();
  console.log(`Extracted Wikipedia title: ${title}`);
  return title;
}

// 2. Get summary from Wikipedia
export async function wikiSummary(rawInput) {
  try {
    const topic = await getWikipediaTitleFromInput(rawInput);
    const sanitizedTopic = topic.replace(/\s+/g, "_");
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      sanitizedTopic
    )}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Wikipedia API returned status ${response.status}`);
    }

    const data = await response.json();
    return data.extract || "No summary found.";
  } catch (err) {
    return `Failed to fetch Wikipedia summary: ${err.message}`;
  }
}
