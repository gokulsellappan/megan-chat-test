import fetch from "node-fetch";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

// 1. Get Weather
export async function getWeather(city) {
  try {
    const response = await fetch(`https://wttr.in/${city}?format=3`);
    if (response.ok) {
      const text = await response.text();
      return text.trim();
    } else {
      return `Could not retrieve weather for ${city}.`;
    }
  } catch (err) {
    return `An error occurred while retrieving weather for ${city}: ${err.message}`;
  }
}

// 2. DuckDuckGo Search (via API or scraping fallback)
// Quick start - SearXNG (completely free, no API key)
export async function searchWeb(query) {
  try {
    const response = await axios.get("https://search.bus-hit.me/search", {
      params: {
        q: query,
        format: "json",
        categories: "general",
      },
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SearchBot/1.0)",
      },
      timeout: 10000,
    });

    const results =
      response.data.results
        ?.slice(0, 3)
        .map((result) => `${result.title} - ${result.url}`) || [];

    return results.length > 0 ? results.join("\n") : "No results found.";
  } catch (error) {
    // Fallback to another SearXNG instance
    try {
      const fallbackResponse = await axios.get(
        "https://searx.tiekoetter.com/search",
        {
          params: {
            q: query,
            format: "json",
          },
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; SearchBot/1.0)",
          },
          timeout: 10000,
        }
      );

      const fallbackResults =
        fallbackResponse.data.results
          ?.slice(0, 3)
          .map((result) => `${result.title} - ${result.url}`) || [];

      return fallbackResults.length > 0
        ? fallbackResults.join("\n")
        : "No results found.";
    } catch (fallbackError) {
      return `Search error: ${error.message}`;
    }
  }
}

// Usage:
// const results = await searchWeb('javascript tutorials');
// console.log(results);

// 3. Send Email via Gmail (using nodemailer)
export async function sendEmail({ to, subject, message, cc }) {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    const mailOptions = {
      from: process.env.GMAIL_USER,
      to,
      cc,
      subject,
      text: message,
    };

    await transporter.sendMail(mailOptions);
    return `Email sent successfully to ${to}`;
  } catch (err) {
    return `Failed to send email: ${err.message}`;
  }
}

// 4. Get News
export async function getNews(topic, country = "us") {
  try {
    const url = `https://newsapi.org/v2/top-headlines?q=${encodeURIComponent(
      topic
    )}&country=${country}&apiKey=${process.env.NEWS_API_KEY}`;
    const response = await fetch(url);
    console.log(`Fetching news from: ${JSON.stringify(response)}`);
    const data = await response.json();
    if (data.articles?.length > 0) {
      return data.articles
        .slice(0, 5)
        .map((a) => `${a.title} - ${a.url}`)
        .join("\n");
    } else {
      return "No news found.";
    }
  } catch (err) {
    return `Failed to fetch news: ${err.message}`;
  }
}

// 5. Currency Conversion
export async function convertCurrency(amount, fromCurrency, toCurrency) {
  try {
    const url = `https://api.apilayer.com/currency_data/live?source=${fromCurrency}&currencies=${toCurrency}`;
    const response = await fetch(url, {
      headers: { apikey: process.env.EXCHANGE_API_KEY },
    });

    console.log(`Fetching conversion rate from: ${response}`);
    const data = await response.json();
    if (!data.success) return "Currency conversion failed.";

    const rate = data.quotes?.[`${fromCurrency}${toCurrency}`.toUpperCase()];
    if (!rate)
      return `Conversion rate from ${fromCurrency} to ${toCurrency} not found.`;

    const converted = amount * rate;
    return `${amount} ${fromCurrency} = ${converted.toFixed(2)} ${toCurrency}`;
  } catch (err) {
    return `An error occurred while converting currency: ${err.message}`;
  }
}

// 6. Wikipedia Summary
export async function wikiSummary(topic) {
  try {
    const sanitizedTopic = topic.replace(/\s+/g, "_");
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      sanitizedTopic
    )}`;

    const response = await fetch(url);
    console.log(response);
    if (!response.ok) {
      throw new Error(`Wikipedia API returned status ${response.status}`);
    }

    const data = await response.json();
    return data.extract || "No summary found.";
  } catch (err) {
    return `Failed to fetch Wikipedia summary: ${err.message}`;
  }
}
