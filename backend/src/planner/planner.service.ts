import { Injectable } from '@nestjs/common';

import { getLlmConfig, PLANNER_PROMPT_VERSION } from '../llm/llm.config';
import { LlmService } from '../llm/llm.service';

type GeneratePlanInput = {
  specMarkdown: string;
};

@Injectable()
export class PlannerService {
  constructor(private readonly llmService: LlmService) {}

  async generatePlan(input: GeneratePlanInput) {
    const config = getLlmConfig();

    const planMarkdown = await this.llmService.createChatCompletion({
      model: config.plannerModel,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: [
            'You are a senior engineering planner.',
            'Transform the user spec into a practical MVP implementation plan for a web product.',
            '',
            'Rules:',
            '- Be faithful to the spec. Do not invent missing requirements.',
            '- If something is missing or ambiguous, list it under "Open Questions".',
            '- If you make any assumption, put it under "Assumptions".',
            '- Prefer the simplest approach that works (MVP mindset). Avoid heavy infrastructure.',
            '- Output must be a single Markdown document. No JSON. No code fences.',
            '',
            'Target stack constraints:',
            '- Backend: NestJS (TypeScript)',
            '- Frontend: React (TypeScript)',
            '- Avoid: Kafka, k8s, event sourcing, graph DBs',
            '',
            'Use these headings exactly (in this order):',
            '1. Overview',
            '2. Scope',
            '3. Assumptions',
            '4. Data Model',
            '5. API Contracts',
            '6. UI Pages',
            '7. Implementation Steps',
            '8. Edge Cases',
            '9. Open Questions',
            '',
            'Formatting:',
            '- Use concise bullet points.',
            '- Include endpoint paths + request/response shapes where relevant.',
            '- Keep the plan MVP-sized; do not add "future work" unless required by the spec.',
          ].join('\n'),
        },
        {
          role: 'user',
          content: [
            'User spec (markdown):',
            input.specMarkdown,
          ].join('\n'),
        },
      ],
    });

    return {
      planMarkdown,
      model: config.plannerModel,
      promptVersion: PLANNER_PROMPT_VERSION,
    };
  }
}