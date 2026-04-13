import axios from 'axios';
import { searchWeb, askWithSearch } from '../geminiClient.js';
import { model } from '../geminiClient.js';

jest.mock('axios');
jest.mock('../geminiClient.js'); // Mocking searchWeb and model

describe('geminiClient', () => {
  describe('searchWeb', () => {
    const originalApiKey = process.env.GOOGLE_SEARCH_API_KEY;
    const originalCx = process.env.GOOGLE_CX;

    beforeAll(() => {
      process.env.GOOGLE_SEARCH_API_KEY = 'mock-api-key';
      process.env.GOOGLE_CX = 'mock-cx';
    });

    afterAll(() => {
      process.env.GOOGLE_SEARCH_API_KEY = originalApiKey;
      process.env.GOOGLE_CX = originalCx;
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    test('should fetch search results and return them in the correct format', async () => {
      const mockResponseData = {
        items: [
          {
            title: 'Result 1',
            link: 'http://example.com/1',
            snippet: 'Snippet 1',
          },
          {
            title: 'Result 2',
            link: 'http://example.com/2',
            snippet: 'Snippet 2',
          },
        ],
      };
      axios.get.mockResolvedValue({ data: mockResponseData });

      const query = 'test search';
      const results = await searchWeb(query);

      expect(axios.get).toHaveBeenCalledWith('https://www.googleapis.com/customsearch/v1', {
        params: {
          q: query,
          key: 'mock-api-key',
          cx: 'mock-cx',
        },
      });
      expect(results).toEqual([
        {
          title: 'Result 1',
          link: 'http://example.com/1',
          snippet: 'Snippet 1',
        },
        {
          title: 'Result 2',
          link: 'http://example.com/2',
          snippet: 'Snippet 2',
        },
      ]);
    });

    test('should throw an error if GOOGLE_SEARCH_API_KEY is missing', async () => {
      process.env.GOOGLE_SEARCH_API_KEY = undefined;
      await expect(searchWeb('test query')).rejects.toThrow(
        'Missing GOOGLE_SEARCH_API_KEY or GOOGLE_CX in environment variables.'
      );
      process.env.GOOGLE_SEARCH_API_KEY = 'mock-api-key';
    });

    test('should throw an error if GOOGLE_CX is missing', async () => {
      process.env.GOOGLE_CX = undefined;
      await expect(searchWeb('test query')).rejects.toThrow(
        'Missing GOOGLE_SEARCH_API_KEY or GOOGLE_CX in environment variables.'
      );
      process.env.GOOGLE_CX = 'mock-cx';
    });

    test('should return an empty array if no items are returned', async () => {
      axios.get.mockResolvedValue({ data: { items: [] } });
      const query = 'empty search';
      const results = await searchWeb(query);
      expect(results).toEqual([]);
    });
  });

  describe('askWithSearch', () => {
    const mockSearchResults = [
      { title: 'AI History', snippet: 'The history of AI.', link: 'http://ai.com/history' },
      { title: 'Modern AI', snippet: 'Current AI trends.', link: 'http://ai.com/modern' },
    ];
    const mockGeminiResponse = 'Based on the results, AI has a rich history and evolving trends.';

    beforeEach(() => {
      searchWeb.mockResolvedValue(mockSearchResults);
      model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    test('should call searchWeb and generate content with the formatted prompt', async () => {
      const query = 'history and trends of AI';
      await askWithSearch(query);

      expect(searchWeb).toHaveBeenCalledWith(query);

      const expectedContext = `1. AI History\nThe history of AI.\nhttp://ai.com/history\n\n2. Modern AI\nCurrent AI trends.\nhttp://ai.com/modern`;
      const expectedPrompt = `Based on the following web search results, answer the question: "${query}"\n\n${expectedContext}`;

      expect(model.generateContent).toHaveBeenCalledWith(expectedPrompt);
    });

    test('should handle cases where searchWeb returns no results', async () => {
      searchWeb.mockResolvedValue([]);
      const query = 'search with no results';
      await askWithSearch(query);

      expect(searchWeb).toHaveBeenCalledWith(query);
      const expectedPromptWithoutContext = `Based on the following web search results, answer the question: "${query}"\n\n`;
      expect(model.generateContent).toHaveBeenCalledWith(expectedPromptWithoutContext);
    });
  });
});