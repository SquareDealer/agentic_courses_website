import type { DeepDiveGenerationResult } from '../generation/deep-dive-generation.service';
import { normalizeTerm } from '../utils/normalize-term';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('```')) {
    return trimmed;
  }

  return trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function readRequiredString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid ${fieldName}`);
  }

  return value.trim();
}

function readOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseExplorableTerms(value: unknown): DeepDiveGenerationResult['explorableTerms'] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid explorableTerms');
  }

  const parsed = value.flatMap((item, index) => {
    if (typeof item === 'string') {
      const label = item.trim();
      if (!label) {
        return [];
      }

      return [
        {
          label,
          normalizedLabel: normalizeTerm(label),
        },
      ];
    }

    if (!isRecord(item)) {
      throw new Error(`Invalid explorableTerms[${index}]`);
    }

    const label = readRequiredString(item.label, `explorableTerms[${index}].label`);
    const normalizedCandidate =
      typeof item.normalizedLabel === 'string' ? item.normalizedLabel : label;
    const normalizedLabel = normalizeTerm(normalizedCandidate);

    if (!normalizedLabel) {
      throw new Error(`Invalid explorableTerms[${index}].normalizedLabel`);
    }

    return [
      {
        label,
        normalizedLabel,
        reason: readOptionalString(item.reason),
      },
    ];
  });

  return parsed.slice(0, 12);
}

export function parseDeepDiveGenerationResponseJson(raw: string): DeepDiveGenerationResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(unwrapJsonBlock(raw));
  } catch {
    throw new Error('Invalid deep-dive JSON');
  }

  if (!isRecord(parsed)) {
    throw new Error('Invalid deep-dive payload');
  }

  return {
    title: readRequiredString(parsed.title, 'title'),
    shortDefinition: readRequiredString(parsed.shortDefinition, 'shortDefinition'),
    explanation: readRequiredString(parsed.explanation, 'explanation'),
    whyItMatters: readOptionalString(parsed.whyItMatters),
    explorableTerms: parseExplorableTerms(parsed.explorableTerms),
  };
}
