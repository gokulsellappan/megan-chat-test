import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const searchWeb = async (query) => {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
  const cx = process.env.GOOGLE_CX; // Custom search engine ID
  const response = await axios.get(
    `https://www.googleapis.com/customsearch/v1?q=${encodeURIComponent(
      query
    )}&key=${apiKey}&cx=${cx}`
  );
  console.log(response.data.items);

  return response.data.items.map((item) => ({
    title: item.title,
    link: item.link,
    snippet: item.snippet,
  }));
};

export { searchWeb };
