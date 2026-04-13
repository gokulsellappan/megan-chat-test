import readline from 'readline';
import { chatWithBot } from '../chat.js';
import '../main.js';

jest.mock('readline');
jest.mock('../chat.js');

describe('main.js', () => {
  let mockRl;
  let mockQuestion;
  let mockChatWithBot;

  beforeEach(() => {
    jest.clearAllMocks();

    mockQuestion = jest.fn();
    mockRl = {
      question: mockQuestion,
      close: jest.fn(),
      output: { write: jest.fn() },
    };
    readline.createInterface.mockReturnValue(mockRl);

    mockChatWithBot = jest.fn().mockResolvedValue('Mock Bot Response');
    chatWithBot.mockImplementation(mockChatWithBot);
  });

  test('should initialize readline interface', () => {
    expect(readline.createInterface).toHaveBeenCalledWith({
      input: process.stdin,
      output: process.stdout,
    });
  });

  test('should call rl.question to start the chat loop', () => {
    expect(mockRl.question).toHaveBeenCalled();
  });

  test('should call chatWithBot with user input and log the response', async () => {
    const userInput = 'Hello!';
    const botResponse = 'Hi there!';
    chatWithBot.mockResolvedValue(botResponse);

    mockQuestion.mockImplementation((prompt, callback) => {
      callback(userInput);
    });

    await new Promise(resolve => setTimeout(resolve, 50));

    expect(chatWithBot).toHaveBeenCalledWith(userInput);
    expect(mockRl.output.write).toHaveBeenCalledWith(expect.stringContaining(`Bot: ${botResponse}`));
    expect(mockRl.question).toHaveBeenCalledTimes(2);
  });

  test('should handle errors in chatWithBot gracefully', async () => {
    const userInput = 'Error message';
    chatWithBot.mockRejectedValue(new Error('Chat failed'));

    mockQuestion.mockImplementation((prompt, callback) => {
      callback(userInput);
    });

    await new Promise(resolve => setTimeout(resolve, 50));

    expect(chatWithBot).toHaveBeenCalledWith(userInput);
  });
});