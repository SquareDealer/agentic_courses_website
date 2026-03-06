import { normalizeTerm } from './normalize-term';

describe('normalizeTerm', () => {
  it('trims, lowercases and collapses repeated whitespace', () => {
    expect(normalizeTerm('   Quantum   FIELD   Theory  ')).toBe(
      'quantum field theory',
    );
  });
});
