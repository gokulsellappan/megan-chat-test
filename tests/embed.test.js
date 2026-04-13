import { getEmbedding } from '../embed.js';
import { pipeline } from '@xenova/transformers';

jest.mock('@xenova/transformers', () => ({
  pipeline: jest.fn().mockResolvedValue({
     extractor: jest.fn().mockResolvedValue({
      data: new Float32Array([0.1, 0.2, 0.3, 0.4]),
    }),
  }),
}));

describe('getEmbedding', () => {
  let mockExtractor;

  beforeEach(() => {
    mockExtractor = pipeline('feature-extraction').extractor;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should return an array of floats representing the embedding', async () => {
    const text = 'This is a test sentence.';
    const embedding = await getEmbedding(text);

    expect(pipeline).toHaveBeenCalledWith('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    expect(mockExtractor).toHaveBeenCalledWith(text, { pooling: 'mean', normalize: true });

    expect(Array.isArray(embedding)).toBe(true);
    expect(embedding.length).toBeGreaterThan(0);
    embedding.forEach(value => {
      expect(typeof value).toBe('number');
    });

    expect(embedding).toEqual([0.1, 0.2, 0.3, 0.4]);
  });

  test('should handle empty string input', async () => {
    const text = '';
    await getEmbedding(text);
    expect(mockExtractor).toHaveBeenCalledWith(text, { pooling: 'mean', normalize: true });
  });
});