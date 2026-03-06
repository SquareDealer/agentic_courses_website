export const normalizeTerm = (term: string): string =>
  term.trim().toLowerCase().replace(/\s+/g, ' ');
