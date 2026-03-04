import { ReviewerService } from '../src/reviewer/reviewer.service';

describe('ReviewerService', () => {
  it('retries once when reviewer JSON is invalid', async () => {
    const llmService = {
      createChatCompletion: jest
        .fn()
        .mockResolvedValueOnce('not json')
        .mockResolvedValueOnce(
          JSON.stringify({
            scorePercent: 82,
            summary: 'Useful spec with minor gaps.',
            issues: [],
            ambiguities: [],
            missingRequirements: [],
            strongPoints: ['Clear core flow'],
            suggestions: [],
          }),
        ),
    };
    const reviewerService = new ReviewerService(llmService as never);

    const result = await reviewerService.generateReview({
      rubricMarkdown: 'Rubric',
      specMarkdown: 'Spec',
      planMarkdown: 'Plan',
    });

    expect(result.review.scorePercent).toBe(82);
    expect(result.review.strongPoints).toEqual(['Clear core flow']);
    expect(llmService.createChatCompletion).toHaveBeenCalledTimes(2);
  });

  it('throws LLM_PARSE_ERROR after two invalid responses', async () => {
    const llmService = {
      createChatCompletion: jest
        .fn()
        .mockResolvedValueOnce('still not json')
        .mockResolvedValueOnce('also not json'),
    };
    const reviewerService = new ReviewerService(llmService as never);

    await expect(
      reviewerService.generateReview({
        rubricMarkdown: 'Rubric',
        specMarkdown: 'Spec',
      }),
    ).rejects.toMatchObject({
      message: 'LLM_PARSE_ERROR',
      status: 500,
    });
    expect(llmService.createChatCompletion).toHaveBeenCalledTimes(2);
  });
});
