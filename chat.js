import { model, askWithSearch } from "./geminiClient.js";
import { wikiSummary } from "./wiki.js";
import { index } from "./pineconeClient.js";
import { getEmbedding } from "./embed.js";
import { SYSTEM_PROMPT } from "./prompt.js";
import { v4 as uuidv4 } from "uuid";
import { formatISO } from "date-fns";
import { getWeather, sendEmail, getNews, convertCurrency } from "./tools.js";

export async function chatWithBot(userInput) {
  const now = new Date();
  const timestamp = formatISO(now);
  const userEmbedding = await getEmbedding(userInput);

  // === TOOL DETECTION & EXECUTION ===
  let rawToolResponse = null;

  const input = userInput.toLowerCase();

  if (input.startsWith("weather ")) {
    const city = userInput.replace(/^weather in /i, "").trim();
    rawToolResponse = await getWeather(city);
  } else if (input.startsWith("search ")) {
    const query = userInput.replace(/^search /i, "").trim();
    rawToolResponse = await askWithSearch(query);
  } else if (input.startsWith("news about ")) {
    const topic = userInput.replace(/^news about /i, "").trim();
    rawToolResponse = await getNews(topic);
  } else if (input.startsWith("wiki ")) {
    const topic = userInput.replace(/^wiki /i, "").trim();
    rawToolResponse = await wikiSummary(topic);
  } else if (input.startsWith("convert ")) {
    // Example: convert 100 usd to inr
    const parts = userInput.match(/convert (\d+\.?\d*) (\w{3}) to (\w{3})/i);
    if (parts) {
      const [, amount, from, to] = parts;
      rawToolResponse = await convertCurrency(parseFloat(amount), from, to);
    }
  } else if (input.startsWith("send email to ") || /^to:/i.test(input)) {
    let to, subject, message;

    // Inline format
    if (input.startsWith("send email to ")) {
      const match = input.match(
        /send email to (.+?) subject (.+?) message (.+)/i
      );
      if (match) {
        [, to, subject, message] = match;
      }
    }
    // Structured format
    else {
      const toMatch = input.match(/to:\s*(.+)/i);
      const subjectMatch = input.match(/(?:subject|sub):\s*(.+)/i);

      // Extract everything after the subject line as message
      const lines = input.split("\n");
      let subjectLineIndex = lines.findIndex((line) =>
        /(?:subject|sub):/i.test(line)
      );
      if (subjectLineIndex !== -1) {
        message = lines
          .slice(subjectLineIndex + 1)
          .join("\n")
          .trim();
      }

      to = toMatch?.[1]?.trim();
      subject = subjectMatch?.[1]?.trim();
    }

    // If all parts were extracted
    if (to && subject && message) {
      rawToolResponse = await sendEmail({ to, subject, message });
    }
  }

  if (rawToolResponse) {
    const result = await model.generateContent(
      `Explain this result clearly to the user:\n${rawToolResponse}`
    );
    const toolResponse = result.response.text();
    // Save interaction to memory
    const botEmbedding = await getEmbedding(toolResponse);
    await index.upsert([
      {
        id: uuidv4(),
        values: userEmbedding,
        metadata: {
          text: `User: ${userInput}`,
          timestamp,
        },
      },
      {
        id: uuidv4(),
        values: botEmbedding,
        metadata: {
          text: `Bot: ${toolResponse}`,
          timestamp,
        },
      },
    ]);
    return toolResponse;
  }

  // === FALLBACK TO MEMORY + GEMINI CHAT ===
  const memoryRes = await index.query({
    vector: userEmbedding,
    topK: 10,
    includeMetadata: true,
  });

  const memoryContext = memoryRes.matches
    .filter((m) => m.metadata?.text)
    .map((m) => m.metadata.text)
    .join("\n");

  const prompt = `${SYSTEM_PROMPT}\n\nHere is your memory:\n${memoryContext}\n\nNow respond to the user:\nUser: ${userInput}\nBot:`;

  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
  });

  const botResponse = result.response.text();
  const botEmbedding = await getEmbedding(botResponse);

  await index.upsert([
    {
      id: uuidv4(),
      values: userEmbedding,
      metadata: {
        text: `User: ${userInput}`,
        timestamp,
      },
    },
    {
      id: uuidv4(),
      values: botEmbedding,
      metadata: {
        text: `Bot: ${botResponse}`,
        timestamp,
      },
    },
  ]);

  return botResponse;
}
