import {
  BadGatewayException,
  HttpException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { getLlmConfig } from './llm.config';

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

type CreateChatCompletionInput = {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
};

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

@Injectable()
export class LlmService {
  async createChatCompletion(
    input: CreateChatCompletionInput,
  ): Promise<string> {
    const config = getLlmConfig();

    if (!config.apiKey) {
      throw new InternalServerErrorException('LLM API key is not configured');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: input.model,
          messages: input.messages,
          temperature: input.temperature ?? config.temperature,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new BadGatewayException(
          `LLM provider error (${response.status})`,
        );
      }

      const payload = (await response.json()) as ChatCompletionResponse;
      const content = payload.choices?.[0]?.message?.content;

      if (typeof content !== 'string' || content.trim().length === 0) {
        throw new BadGatewayException('LLM provider returned an empty response');
      }

      return content;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new BadGatewayException('LLM provider timeout');
      }

      throw new BadGatewayException('LLM provider request failed');
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
