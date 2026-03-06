export type ReviewSeverity = 'low' | 'medium' | 'high';

export type ReviewIssue = {
  title: string;
  detail: string;
  severity: ReviewSeverity;
  howToFix: string;
};

export type ReviewAmbiguity = {
  unclearPart: string;
  whyUnclear: string;
  questionsToAsk: string[];
};

export type ReviewSuggestion = {
  suggestion: string;
  rationale: string;
};

export type ReviewResponseDto = {
  scorePercent: number;
  summary: string;
  issues: ReviewIssue[];
  ambiguities: ReviewAmbiguity[];
  missingRequirements: string[];
  strongPoints: string[];
  suggestions: ReviewSuggestion[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid ${fieldName}`);
  }

  return value;
}

function readStringArray(value: unknown, fieldName: string): string[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid ${fieldName}`);
  }

  return value.map((item, index) =>
    readString(item, `${fieldName}[${index}]`),
  );
}

function readIssues(value: unknown): ReviewIssue[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid issues');
  }

  return value.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid issues[${index}]`);
    }

    const severity = item.severity;

    if (severity !== 'low' && severity !== 'medium' && severity !== 'high') {
      throw new Error(`Invalid issues[${index}].severity`);
    }

    return {
      title: readString(item.title, `issues[${index}].title`),
      detail: readString(item.detail, `issues[${index}].detail`),
      severity,
      howToFix: readString(item.howToFix, `issues[${index}].howToFix`),
    };
  });
}

function readAmbiguities(value: unknown): ReviewAmbiguity[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid ambiguities');
  }

  return value.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid ambiguities[${index}]`);
    }

    return {
      unclearPart: readString(
        item.unclearPart,
        `ambiguities[${index}].unclearPart`,
      ),
      whyUnclear: readString(
        item.whyUnclear,
        `ambiguities[${index}].whyUnclear`,
      ),
      questionsToAsk: readStringArray(
        item.questionsToAsk,
        `ambiguities[${index}].questionsToAsk`,
      ),
    };
  });
}

function readSuggestions(value: unknown): ReviewSuggestion[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid suggestions');
  }

  return value.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid suggestions[${index}]`);
    }

    return {
      suggestion: readString(
        item.suggestion,
        `suggestions[${index}].suggestion`,
      ),
      rationale: readString(item.rationale, `suggestions[${index}].rationale`),
    };
  });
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

export function parseReviewResponseJson(raw: string): ReviewResponseDto {
  let parsed: unknown;

  try {
    parsed = JSON.parse(unwrapJsonBlock(raw));
  } catch {
    throw new Error('Invalid reviewer JSON');
  }

  if (!isRecord(parsed)) {
    throw new Error('Invalid review payload');
  }

  const scorePercent = parsed.scorePercent;

  if (
    typeof scorePercent !== 'number' ||
    !Number.isInteger(scorePercent) ||
    scorePercent < 0 ||
    scorePercent > 100
  ) {
    throw new Error('Invalid scorePercent');
  }

  return {
    scorePercent,
    summary: readString(parsed.summary, 'summary'),
    issues: readIssues(parsed.issues),
    ambiguities: readAmbiguities(parsed.ambiguities),
    missingRequirements: readStringArray(
      parsed.missingRequirements,
      'missingRequirements',
    ),
    strongPoints: readStringArray(parsed.strongPoints, 'strongPoints'),
    suggestions: readSuggestions(parsed.suggestions),
  };
}
