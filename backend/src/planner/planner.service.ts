import { Injectable } from '@nestjs/common';

import { getLlmConfig, PLANNER_PROMPT_VERSION } from '../llm/llm.config';
import { LlmService } from '../llm/llm.service';

type GeneratePlanInput = {
  taskPromptMarkdown: string;
  specMarkdown: string;
};

@Injectable()
export class PlannerService {
  constructor(private readonly llmService: LlmService) {}

  async generatePlan(input: GeneratePlanInput) {
    const config = getLlmConfig();
    const planMarkdown = await this.llmService.createChatCompletion({
      model: config.plannerModel,
      messages: [
        {
          role: 'system',
          content:
            'You convert product specs into implementation plans. Return markdown with these sections: Overview, Assumptions, Steps, Data model, API, Edge cases, Open questions.',
        },
        {
          role: 'user',
          content: [
            'Task prompt:',
            input.taskPromptMarkdown,
            '',
            'User spec:',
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
