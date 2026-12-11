import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { lintContent } from '../../content/lint';

describe('Content linter (Wave 19)', () => {
  const issues = lintContent(content);

  it('finds no errors in the shipped content', () => {
    const errors = issues.filter((i) => i.level === 'error');
    expect(errors, errors.map((e) => `${e.id}: ${e.message}`).join('\n')).toEqual([]);
  });

  it('prints warnings for a human to review', () => {
    for (const w of issues.filter((i) => i.level === 'warn'))
      console.info(`content warning · ${w.id}: ${w.message}`);
    expect(Array.isArray(issues)).toBe(true);
  });

  it('catches real brands, real phone numbers and duplicates', () => {
    const bad = {
      ...content,
      messages: [
        { ...content.messages[0], id: 'x1', text: 'Get free Robux now!!' },
        { ...content.messages[0], id: 'x2', text: 'Get free Robux now!!' },
        { ...content.messages[1], id: 'x3', lesson: 'Call 212-867-5309 for help.' },
      ],
    };
    const found = lintContent(bad).map((i) => `${i.id}: ${i.message}`);
    expect(found.some((f) => f.includes('real brand'))).toBe(true);
    expect(found.some((f) => f.startsWith('x2') && f.includes('same text'))).toBe(true);
    expect(found.some((f) => f.includes('555'))).toBe(true);
  });
});
