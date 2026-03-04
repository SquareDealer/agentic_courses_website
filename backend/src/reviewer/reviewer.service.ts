import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { getLlmConfig, REVIEWER_PROMPT_VERSION } from '../llm/llm.config';
import { LlmService } from '../llm/llm.service';
import {
  parseReviewResponseJson,
  type ReviewResponseDto,
} from '../submissions/dto/review-response.dto';

type GenerateReviewInput = {
  rubricMarkdown: string;
  specMarkdown: string;
  planMarkdown?: string;
};

type GenerateReviewResult = {
  review: ReviewResponseDto;
  rawJson: ReviewResponseDto;
  model: string;
  promptVersion: string;
};

@Injectable()
export class ReviewerService {
  constructor(private readonly llmService: LlmService) {}

  async generateReview(input: GenerateReviewInput): Promise<GenerateReviewResult> {
    const config = getLlmConfig();
    const model = config.reviewerModel;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await this.llmService.createChatCompletion({
        model,
        messages: [
          {
            role: 'system',
            content:
              attempt === 0
                ? 'You review product specs against a rubric. Return only JSON with scorePercent, summary, issues, ambiguities, missingRequirements, strongPoints, and suggestions.'
                : 'Return only strict JSON. No markdown, no prose outside the JSON object.',
          },
          {
            role: 'user',
            content: this.buildPrompt(input),
          },
        ],
      });

      try {
        const review = parseReviewResponseJson(response);

        return {
          review,
          rawJson: review,
          model,
          promptVersion: REVIEWER_PROMPT_VERSION,
        };
      } catch {
        if (attempt === 1) {
          break;
        }
      }
    }

    throw new InternalServerErrorException('LLM_PARSE_ERROR');
  }

  private buildPrompt(input: GenerateReviewInput): string {
    const sections = [
      'Rubric:',
      input.rubricMarkdown,
      '',
      'User spec:',
      input.specMarkdown,
    ];

    if (input.planMarkdown) {
      sections.push('', 'Generated plan:', input.planMarkdown);
    }

    return sections.join('\n');
  }
}
