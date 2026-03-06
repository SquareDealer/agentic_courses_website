import { Injectable } from '@nestjs/common';

import type {
  DeepDiveGenerationRequest,
  DeepDiveGenerationResult,
  DeepDiveGenerationService,
} from './deep-dive-generation.service';
import { normalizeTerm } from '../utils/normalize-term';

@Injectable()
export class MockDeepDiveGenerationService implements DeepDiveGenerationService {
  async generate(input: DeepDiveGenerationRequest): Promise<DeepDiveGenerationResult> {
    const title = input.term.trim();

    return {
      title,
      shortDefinition: `Placeholder definition for "${title}".`,
      explanation:
        `Placeholder explanation for "${title}" from Deep Dive stub provider. ` +
        'This provider can be replaced with a real LLM integration.',
      whyItMatters: `Understanding "${title}" helps connect the current topic to practical use.`,
      explorableTerms: [
        `${title} basics`,
        `${title} examples`,
        `${title} pitfalls`,
      ].map((term) => ({
        label: term,
        normalizedLabel: normalizeTerm(term),
        reason: `Explore how ${term} connects to the current concept.`,
      })),
    };
  }
}
