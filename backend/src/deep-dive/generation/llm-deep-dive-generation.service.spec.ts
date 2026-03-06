import { InternalServerErrorException } from '@nestjs/common';

import { LlmDeepDiveGenerationService } from './llm-deep-dive-generation.service';

describe('LlmDeepDiveGenerationService', () => {
  it('retries once when first response is invalid JSON and then succeeds', async () => {
    const llmService = {
      createChatCompletion: jest
        .fn()
        .mockResolvedValueOnce('not-json')
        .mockResolvedValueOnce(
          JSON.stringify({
            title: 'Node.js Event Loop',
            shortDefinition: 'Coordinates asynchronous execution.',
            explanation: 'It processes queues of callbacks.',
            explorableTerms: [{ label: 'Microtasks', normalizedLabel: 'microtasks' }],
          }),
        ),
    };

    const service = new LlmDeepDiveGenerationService(llmService as never);
    const result = await service.generate({
      term: 'Event Loop',
      contextText: 'Context',
      parentTerm: 'JavaScript Runtime',
      moduleTitle: 'Async JavaScript',
      courseTitle: 'Node.js Basics',
    });

    expect(result.title).toBe('Node.js Event Loop');
    expect(llmService.createChatCompletion).toHaveBeenCalledTimes(2);
  });

  it('throws clear server error when parsing fails twice', async () => {
    const llmService = {
      createChatCompletion: jest.fn().mockResolvedValue('still-invalid-json'),
    };

    const service = new LlmDeepDiveGenerationService(llmService as never);

    await expect(
      service.generate({
        term: 'Event Loop',
        contextText: 'Context',
      }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
