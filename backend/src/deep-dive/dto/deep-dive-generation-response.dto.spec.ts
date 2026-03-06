import { parseDeepDiveGenerationResponseJson } from './deep-dive-generation-response.dto';

describe('parseDeepDiveGenerationResponseJson', () => {
  it('parses a valid deep-dive JSON response', () => {
    const parsed = parseDeepDiveGenerationResponseJson(
      JSON.stringify({
        title: 'Event Loop',
        shortDefinition: 'A runtime loop that processes queued tasks.',
        explanation: 'The event loop executes asynchronous callbacks.',
        whyItMatters: 'It explains non-blocking I/O.',
        explorableTerms: [
          {
            label: 'Microtasks',
            normalizedLabel: 'microtasks',
          },
          {
            label: 'Macrotasks',
            normalizedLabel: 'macrotasks',
            reason: 'Understand callback scheduling.',
          },
        ],
      }),
    );

    expect(parsed.title).toBe('Event Loop');
    expect(parsed.explorableTerms).toHaveLength(2);
    expect(parsed.explorableTerms[1]?.reason).toBe('Understand callback scheduling.');
  });

  it('accepts string explorableTerms and normalizes them', () => {
    const parsed = parseDeepDiveGenerationResponseJson(
      JSON.stringify({
        title: 'Closures',
        shortDefinition: 'A function with retained lexical scope.',
        explanation: 'Closures allow data encapsulation.',
        explorableTerms: [' Lexical Scope ', 'Closure Pitfalls'],
      }),
    );

    expect(parsed.explorableTerms).toEqual([
      { label: 'Lexical Scope', normalizedLabel: 'lexical scope' },
      { label: 'Closure Pitfalls', normalizedLabel: 'closure pitfalls' },
    ]);
  });

  it('throws on invalid response shape', () => {
    expect(() =>
      parseDeepDiveGenerationResponseJson(
        JSON.stringify({
          title: 'Only title',
        }),
      ),
    ).toThrow();
  });
});
