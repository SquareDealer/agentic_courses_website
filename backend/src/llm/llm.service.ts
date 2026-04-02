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

  // Retry config
  maxRetries?: number; // default 1

  // If your provider supports OpenAI-style response_format
  responseFormat?: 'text' | 'json_object'; // default 'text'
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
  async createChatCompletion(input: CreateChatCompletionInput): Promise<string> {
    const config = getLlmConfig();

    if (!config.apiKey) {
      throw new InternalServerErrorException('LLM API key is not configured');
    }

    const maxRetries = input.maxRetries ?? 1;
    const responseFormat = input.responseFormat ?? 'text';

    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

      try {
        const body: Record<string, unknown> = {
          model: input.model,
          messages: input.messages,
          temperature: input.temperature ?? config.temperature,
        };

        // Optional: OpenAI compatible response_format (not supported by every proxy)
        if (responseFormat === 'json_object') {
          body.response_format = { type: 'json_object' };
        }

        const response = await fetch(`${config.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        const text = await response.text();

        if (!response.ok) {
          // Retry on 429 and 5xx
          if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
            await this.sleep(this.backoffMs(attempt));
            continue;
          }

          throw new BadGatewayException(
            `LLM provider error (${response.status}): ${this.safeSnippet(text)}`,
          );
        }

        // Parse JSON payload
        let payload: ChatCompletionResponse | null = null;
        try {
          payload = JSON.parse(text) as ChatCompletionResponse;
        } catch {
          throw new BadGatewayException(
            `LLM provider returned invalid JSON: ${this.safeSnippet(text)}`,
          );
        }

        const content = payload.choices?.[0]?.message?.content;

        if (typeof content !== 'string' || content.trim().length === 0) {
          throw new BadGatewayException('LLM provider returned an empty response');
        }

        return content;
      } catch (error) {
        lastError = error;

        if (error instanceof HttpException) {
          throw error;
        }

        if (error instanceof Error && error.name === 'AbortError') {
          // Retry timeouts
          if (attempt < maxRetries) {
            await this.sleep(this.backoffMs(attempt));
            continue;
          }
          throw new BadGatewayException('LLM provider timeout');
        }

        // Retry generic network failures
        if (attempt < maxRetries) {
          await this.sleep(this.backoffMs(attempt));
          continue;
        }

        throw new BadGatewayException('LLM provider request failed');
      } finally {
        clearTimeout(timeoutId);
      }
    }

    // Should never happen due to throws above, but keep safe.
    throw new BadGatewayException(
      lastError instanceof Error ? lastError.message : 'LLM provider request failed',
    );
  }

  private backoffMs(attempt: number): number {
    // 250ms, 500ms, 1000ms, ... capped
    const base = 250 * Math.pow(2, attempt);
    return Math.min(base, 2000);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private safeSnippet(text: string): string {
    const trimmed = (text ?? '').replace(/\s+/g, ' ').trim();
    if (trimmed.length <= 500) return trimmed;
    return `${trimmed.slice(0, 500)}...`;
  }
}