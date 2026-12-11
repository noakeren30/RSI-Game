import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { coverage, localize, unknownIds, type LanguagePack } from '../../content/i18n';

const first = content.messages[0];
const q = content.quiz[0];

describe('Translation scaffold (Wave 19)', () => {
  it('lays a pack over the content and keeps the rest in English', () => {
    const pack: LanguagePack = {
      lang: 'xx',
      name: 'Test',
      messages: { [first.id]: { text: 'Un mensaje traducido de prueba' } },
    };
    const out = localize(content, pack);
    expect(out.messages[0].text).toBe('Un mensaje traducido de prueba');
    expect(out.messages[0].lesson).toBe(first.lesson);
    expect(out.messages[1]).toEqual(content.messages[1]);
    expect(coverage(content, pack)).toBeGreaterThan(0);
  });

  it('keeps English when a translation is too long for a card or changes the answers', () => {
    const pack: LanguagePack = {
      lang: 'xx',
      name: 'Test',
      messages: { [first.id]: { text: 'x'.repeat(300) } },
      quiz: { [q.id]: { answers: ['only one'] } },
    };
    const out = localize(content, pack);
    expect(out.messages[0].text).toBe(first.text);
    expect(out.quiz[0].answers).toEqual(q.answers);
  });

  it('reports ids that match nothing', () => {
    const pack: LanguagePack = { lang: 'xx', name: 'Test', messages: { 'no-such-card': {} } };
    expect(unknownIds(content, pack)).toEqual(['no-such-card']);
  });

  it('every shipped language pack matches the content', () => {
    const packs = import.meta.glob<LanguagePack>('../../content/locales/*.json', {
      eager: true,
      import: 'default',
    });
    for (const [file, pack] of Object.entries(packs)) {
      if (file.endsWith('template.json')) continue;
      expect(unknownIds(content, pack), file).toEqual([]);
    }
  });
});
