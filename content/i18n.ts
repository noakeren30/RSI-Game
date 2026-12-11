import { MessageSchema, QuizSchema, type Content } from './schema';

/**
 * Wave 19: the translation scaffold. A language pack is a JSON file in content/locales/
 * (for example `es.json`) that gives new wording for cards, quiz questions, bosses and
 * sectors by id. Anything a pack leaves out stays in English, so a pack can grow a bit at a
 * time. Load one with `?lang=es` in the address. `npm run i18n:template` writes an English
 * template of every string to translate.
 */
export interface LanguagePack {
  /** Language code, e.g. "es". */
  lang: string;
  /** The language's own name, e.g. "Español". */
  name: string;
  messages?: Record<string, Partial<Record<'label' | 'text' | 'lesson' | 'scan' | 'from', string>>>;
  quiz?: Record<string, { question?: string; answers?: string[]; explain?: string }>;
  bosses?: Record<string, Partial<Record<'name' | 'title' | 'intro' | 'lesson', string>>>;
  sectors?: Record<string, { name?: string }>;
}

/** Ids in a pack that don't match any content: usually a typo or a removed card. */
export function unknownIds(c: Content, pack: LanguagePack): string[] {
  const known = (list: { id: string }[]) => new Set(list.map((x) => x.id));
  const check = (ids: object | undefined, set: Set<string>) =>
    Object.keys(ids ?? {}).filter((id) => !set.has(id));
  return [
    ...check(pack.messages, known(c.messages)),
    ...check(pack.quiz, known(c.quiz)),
    ...check(pack.bosses, known(c.bosses)),
    ...check(pack.sectors, known(c.sectors)),
  ];
}

/** How much of the content a pack covers, 0–1 (cards and quiz questions). */
export function coverage(c: Content, pack: LanguagePack): number {
  const total = c.messages.length + c.quiz.length;
  const done =
    c.messages.filter((m) => pack.messages?.[m.id]?.text).length +
    c.quiz.filter((q) => pack.quiz?.[q.id]?.question).length;
  return total ? done / total : 0;
}

/**
 * The content with a pack laid over it. Translated cards are checked against the same
 * length limits as English ones (they have to fit on a card); any that don't fit, or quiz
 * questions whose answer count changed, stay in English.
 */
export function localize(c: Content, pack: LanguagePack): Content {
  return {
    ...c,
    messages: c.messages.map((m) => {
      const t = pack.messages?.[m.id];
      if (!t) return m;
      const out = MessageSchema.safeParse({ ...m, ...t });
      return out.success ? out.data : m;
    }),
    quiz: c.quiz.map((q) => {
      const t = pack.quiz?.[q.id];
      if (!t || (t.answers && t.answers.length !== q.answers.length)) return q;
      const out = QuizSchema.safeParse({ ...q, ...t });
      return out.success ? out.data : q;
    }),
    bosses: c.bosses.map((b) => ({ ...b, ...pack.bosses?.[b.id] })),
    sectors: c.sectors.map((s) => ({ ...s, ...pack.sectors?.[s.id] })),
  };
}
