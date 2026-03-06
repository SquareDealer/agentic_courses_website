import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { DEEP_DIVE_PROMPT_VERSION, getLlmConfig } from '../../llm/llm.config';
import { LlmService } from '../../llm/llm.service';
import { parseDeepDiveGenerationResponseJson } from '../dto/deep-dive-generation-response.dto';
import type {
  DeepDiveGenerationRequest,
  DeepDiveGenerationResult,
  DeepDiveGenerationService,
} from './deep-dive-generation.service';

@Injectable()
export class LlmDeepDiveGenerationService implements DeepDiveGenerationService {
  constructor(private readonly llmService: LlmService) {}

  async generate(input: DeepDiveGenerationRequest): Promise<DeepDiveGenerationResult> {
    const config = getLlmConfig();
    const model = config.deepDiveModel;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const raw = await this.llmService.createChatCompletion({
        model,
        temperature: 0.2,
        responseFormat: 'json_object',
        messages: [
          {
            role: 'system',
            content: this.buildSystemPrompt(attempt),
          },
          {
            role: 'user',
            content: this.buildUserPrompt(input),
          },
        ],
      });

      try {
        return parseDeepDiveGenerationResponseJson(raw);
      } catch {
        if (attempt === 1) {
          break;
        }
      }
    }

    throw new InternalServerErrorException('DEEP_DIVE_LLM_PARSE_ERROR');
  }

  private buildSystemPrompt(attempt: number): string {
    if (attempt === 1) {
      return [
        'Return ONLY a strict JSON object.',
        'No markdown. No code fences. No extra keys.',
        'The JSON must match the schema exactly.',
      ].join('\n');
    }

    return [
      'You are a course deep-dive explainer.',
      'Generate a concise learning artifact for one term.',
      '',
      'Output rules:',
      '- Return ONLY valid JSON.',
      '- No markdown, code fences, or extra text.',
      '- Keep language factual and instructional.',
      '- explorableTerms should be concrete follow-up terms, not full questions.',
      '',
      'Required JSON schema:',
      '{',
      '  "title": string,',
      '  "shortDefinition": string,',
      '  "explanation": string,',
      '  "whyItMatters": string (optional),',
      '  "explorableTerms": [',
      '    {',
      '      "label": string,',
      '      "normalizedLabel": string,',
      '      "reason": string (optional)',
      '    }',
      '  ]',
      '}',
      '',
      'Field constraints:',
      '- title: <= 120 chars',
      '- shortDefinition: 1-2 sentences',
      '- explanation: 2-5 short paragraphs worth of text',
      '- explorableTerms: 3-8 entries',
      '- normalizedLabel: lowercase, trimmed, single-spaced label form',
    ].join('\n');
  }

  private buildUserPrompt(input: DeepDiveGenerationRequest): string {
    const sections: string[] = [];

    sections.push(`Prompt version: ${DEEP_DIVE_PROMPT_VERSION}`);
    sections.push(`Selected term: ${input.term}`);

    if (input.parentTerm) {
      sections.push(`Parent term: ${input.parentTerm}`);
    }

    if (input.sourceType) {
      sections.push(`Source type: ${input.sourceType}`);
    }

    if (input.courseTitle) {
      sections.push(`Course context: ${input.courseTitle}`);
    }

    if (input.moduleTitle) {
      sections.push(`Module context: ${input.moduleTitle}`);
    }

    sections.push('');
    sections.push('Relevant source context text:');
    sections.push(input.contextText.trim() || '(empty)');

    return sections.join('\n');
  }
}
