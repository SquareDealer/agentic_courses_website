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
  rawJson: string;
  model: string;
  promptVersion: string;
};

@Injectable()
export class ReviewerService {
  constructor(private readonly llmService: LlmService) {}

  async generateReview(input: GenerateReviewInput): Promise<GenerateReviewResult> {
    const config = getLlmConfig();
    const model = config.reviewerModel;

    const systemPromptAttempt0 = [
      'You are a strict reviewer of developer-written specifications.',
      'Evaluate how clear, complete, consistent, and MVP-ready the spec is, using the rubric provided.',
      '',
      'Hard rules:',
      '- Return ONLY valid JSON matching the schema exactly.',
      '- Do NOT include markdown, code fences, comments, or any text outside the JSON object.',
      '- Do NOT invent requirements, facts, or user actions not present in the spec.',
      '- Be concrete and actionable.',
      '',
      'Scoring guidance (0..100, integer only):',
      '- Clarity and unambiguous language (30)',
      '- Completeness for MVP (30)',
      '- Testability / acceptance criteria (20)',
      '- Consistency and lack of contradictions (10)',
      '- Proper scope control (10)',
      '',
      'Severity:',
      '- high: blocks implementation or causes major rework',
      '- medium: likely to cause bugs or delays',
      '- low: improvement but not blocking',
      '',
      'JSON schema (keys and types must match exactly):',
      '{',
      '  "scorePercent": number,',
      '  "summary": string,',
      '  "issues": [',
      '    { "title": string, "detail": string, "severity": "low"|"medium"|"high", "howToFix": string }',
      '  ],',
      '  "ambiguities": [',
      '    { "unclearPart": string, "whyUnclear": string, "questionsToAsk": string[] }',
      '  ],',
      '  "missingRequirements": string[],',
      '  "strongPoints": string[],',
      '  "suggestions": [',
      '    { "suggestion": string, "rationale": string }',
      '  ]',
      '}',
      '',
      'Output rules:',
      '- scorePercent must be an integer 0..100.',
      '- Provide at least 1 issue and 1 strongPoint.',
      '- issues max 8, ambiguities max 8, suggestions max 8.',
      '- If there are no ambiguities, return an empty array (do not omit the key).',
    ].join('\n');

    const systemPromptAttempt1 = [
      'Return ONLY a strict JSON object.',
      'No markdown. No code fences. No extra keys.',
      'The JSON must match the schema exactly.',
    ].join('\n');

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const raw = await this.llmService.createChatCompletion({
        model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: attempt === 0 ? systemPromptAttempt0 : systemPromptAttempt1,
          },
          {
            role: 'user',
            content: this.buildPrompt(input),
          },
        ],
      });

      try {
        const review = parseReviewResponseJson(raw);

        return {
          review,
          rawJson: raw,
          model,
          promptVersion: REVIEWER_PROMPT_VERSION,
        };
      } catch {
        if (attempt === 1) break;
      }
    }

    throw new InternalServerErrorException('LLM_PARSE_ERROR');
  }

  private buildPrompt(input: GenerateReviewInput): string {
    const parts: string[] = [];

    parts.push('Rubric (markdown):');
    parts.push(input.rubricMarkdown.trim() || '(empty)');
    parts.push('');
    parts.push('User spec (markdown):');
    parts.push(input.specMarkdown.trim() || '(empty)');

    if (input.planMarkdown) {
      parts.push('');
      parts.push('Generated plan (markdown, may be used as additional signal):');
      parts.push(input.planMarkdown.trim());
    }

    return parts.join('\n');
  }
}