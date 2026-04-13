import request from 'supertest';
import app from '../app.js';
import { chatWithBot } from '../chat.js';

// Mock the chatWithBot function
jest.mock('../chat.js');

describe('App Endpoints', () => {
  describe('POST /api/chat', () => {
    test('should return a reply when a valid message is provided', async () => {
      const mockReply = 'This is a mock bot reply.';
      chatWithBot.mockResolvedValue(mockReply);

      const response = await request(app)
        .post('/api/chat')
        .send({ message: 'Hello bot!' });

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty('reply', mockReply);
      expect(chatWithBot).toHaveBeenCalledWith('Hello bot!');
    });

    test('should return 400 if message is missing', async () => {
      const response = await request(app)
        .post('/api/chat')
        .send({});

      expect(response.statusCode).toBe(400);
      expect(response.body).toHaveProperty('error', 'Message is required');
    });

    test('should return 500 on internal server error from chatWithBot', async () => {
      chatWithBot.mockRejectedValue(new Error('Chat bot failed'));

      const response = await request(app)
        .post('/api/chat')
        .send({ message: 'Error test' });

      expect(response.statusCode).toBe(500);
      expect(response.body).toHaveProperty('error', 'Internal server error');
    });
  });
});