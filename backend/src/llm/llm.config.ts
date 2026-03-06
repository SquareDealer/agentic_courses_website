export const PLANNER_PROMPT_VERSION = 'planner-v1';
export const REVIEWER_PROMPT_VERSION = 'reviewer-v1';
export const DEEP_DIVE_PROMPT_VERSION = 'deep-dive-v1';

export type LlmConfig = {
  apiKey: string;
  baseUrl: string;
  plannerModel: string;
  reviewerModel: string;
  deepDiveModel: string;
  temperature: number;
  timeoutMs: number;
};

export function getLlmConfig(): LlmConfig {
  const temperatureValue = Number(process.env.LLM_TEMPERATURE ?? '0.2');
  const timeoutValue = Number(process.env.LLM_TIMEOUT_MS ?? '60000');

  return {
    apiKey: process.env.LLM_API_KEY ?? '',
    baseUrl: process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1',
    plannerModel: process.env.LLM_MODEL_PLANNER ?? 'gpt-4o-mini',
    reviewerModel: process.env.LLM_MODEL_REVIEWER ?? 'gpt-4o-mini',
    deepDiveModel: process.env.LLM_MODEL_DEEP_DIVE ?? 'gpt-4o-mini',
    temperature: Number.isFinite(temperatureValue) ? temperatureValue : 0.2,
    timeoutMs: Number.isFinite(timeoutValue) ? timeoutValue : 60000,
  };
}
