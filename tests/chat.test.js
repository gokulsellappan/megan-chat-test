import { chatWithBot } from '../chat.js';
import * as tools from '../tools.js';
import * as geminiClient from '../geminiClient.js';
import * as pineconeClient from '../pineconeClient.js';
import * as embed from '../embed.js';
import * as wiki from '../wiki.js';

// Mocking dependencies
jest.mock('../tools.js');
jest.mock('../geminiClient.js');
jest.mock('../pineconeClient.js');
jest.mock('../embed.js');
jest.mock('../wiki.js');

describe('chatWithBot', () => {
  const mockEmbedding = [0.1, 0.2];
  const mockMemory = [{ id: '1', metadata: { text: 'User: Hello' } }, { id: '2', metadata: { text: 'Bot: Hi there' } }];

  beforeEach(() => {
    embed.getEmbedding.mockResolvedValue(mockEmbedding);
    pineconeClient.index.query.mockResolvedValue({
      matches: mockMemory,
    });
    pineconeClient.index.upsert.mockResolvedValue({});
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Tool Handling', () => {
    test('should call getWeather tool for "weather in <city>" query', async () => {
      const mockWeatherResponse = 'The weather is sunny.';
      const mockGeminiResponse = 'Explain this result clearly to the user:\n' + mockWeatherResponse;
      tools.getWeather.mockResolvedValue(mockWeatherResponse);
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });

      const userInput = 'weather in London';
      await chatWithBot(userInput);

      expect(tools.getWeather).toHaveBeenCalledWith('London');
      expect(geminiClient.model.generateContent).toHaveBeenCalledWith(mockGeminiResponse);
    });

    test('should call askWithSearch tool for "search <query>"', async () => {
      const mockSearchResponse = 'Search results about AI.';
      const mockGeminiResponse = 'Explain this result clearly to the user:\n' + mockSearchResponse;
      geminiClient.askWithSearch.mockResolvedValue(mockSearchResponse);
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });

      const userInput = 'search artificial intelligence';
      await chatWithBot(userInput);

      expect(geminiClient.askWithSearch).toHaveBeenCalledWith('artificial intelligence');
      expect(geminiClient.model.generateContent).toHaveBeenCalledWith(mockGeminiResponse);
    });

    test('should call getNews tool for "news about <topic>"', async () => {
      const mockNewsResponse = 'Latest tech news.';
      const mockGeminiResponse = 'Explain this result clearly to the user:\n' + mockNewsResponse;
      tools.getNews.mockResolvedValue(mockNewsResponse);
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });

      const userInput = 'news about AI breakthroughs';
      await chatWithBot(userInput);

      expect(tools.getNews).toHaveBeenCalledWith('AI breakthroughs');
      expect(geminiClient.model.generateContent).toHaveBeenCalledWith(mockGeminiResponse);
    });

    test('should call wikiSummary tool for "wiki <topic>"', async () => {
      const mockWikiResponse = 'Summary of quantum physics.';
      const mockGeminiResponse = 'Explain this result clearly to the user:\n' + mockWikiResponse;
      wiki.wikiSummary.mockResolvedValue(mockWikiResponse);
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });

      const userInput = 'wiki quantum computing';
      await chatWithBot(userInput);

      expect(wiki.wikiSummary).toHaveBeenCalledWith('quantum computing');
      expect(geminiClient.model.generateContent).toHaveBeenCalledWith(mockGeminiResponse);
    });

    test('should call convertCurrency tool for "convert <amount> <from> to <to>"', async () => {
      const mockConvertResponse = '$100 USD is 83.15 EUR.';
      const mockGeminiResponse = 'Explain this result clearly to the user:\n' + mockConvertResponse;
      tools.convertCurrency.mockResolvedValue(mockConvertResponse);
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });

      const userInput = 'convert 100 usd to eur';
      await chatWithBot(userInput);

      expect(tools.convertCurrency).toHaveBeenCalledWith(100, 'usd', 'eur');
      expect(geminiClient.model.generateContent).toHaveBeenCalledWith(mockGeminiResponse);
    });

    test('should call sendEmail tool for "send email to ... subject ... message ..."', async () => {
      const mockEmailResponse = 'Email sent successfully.';
      const mockGeminiResponse = 'Explain this result clearly to the user:\n' + mockEmailResponse;
      tools.sendEmail.mockResolvedValue(mockEmailResponse);
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });

      const userInput = 'send email to test@example.com subject Meeting Reminder message Don\'t forget our meeting tomorrow.';
      await chatWithBot(userInput);

      expect(tools.sendEmail).toHaveBeenCalledWith({
        to: 'test@example.com',
        subject: 'Meeting Reminder',
        message: 'Don\'t forget our meeting tomorrow.',
      });
      expect(geminiClient.model.generateContent).toHaveBeenCalledWith(mockGeminiResponse);
    });
  });

  describe('General Chat and Fallback', () => {
    test('should use general chat and memory when no tool is triggered', async () => {
      const mockGeminiResponse = 'This is a general chat response.';
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });

      const userInput = 'Tell me about yourself';
      await chatWithBot(userInput);

      expect(pineconeClient.index.query).toHaveBeenCalled();
      const expectedPrompt = expect.stringContaining('Here is your memory:\nUser: Hello\nBot: Hi there');
      expect(geminiClient.model.generateContent).toHaveBeenCalledWith(
        expect.objectContaining({ contents: [{ role: 'user', parts: [{ text: expectedPrompt }] }] })
      );
      expect(pineconeClient.index.upsert).toHaveBeenCalledTimes(2);
    });

    test('should handle empty input gracefully', async () => {
      const mockGeminiResponse = 'How can I help you today?';
      geminiClient.model.generateContent.mockResolvedValue({
        response: {
          text: () => mockGeminiResponse,
        },
      });
      pineconeClient.index.query.mockResolvedValue({ matches: [] }); // No memory for empty input

      const userInput = '';
      await chatWithBot(userInput);

      expect(geminiClient.model.generateContent).toHaveBeenCalled();
      expect(pineconeClient.index.upsert).toHaveBeenCalledTimes(2);
    });
  });
});