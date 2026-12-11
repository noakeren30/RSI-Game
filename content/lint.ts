import type { Content, Message } from './schema';

/**
 * Wave 19: the content linter. Schema checks catch broken data; this catches content that
 * is valid but not good enough for kids: real brands, real-looking domains, very long
 * sentences, unbalanced sectors, duplicated cards. Run it with `npm run lint:content`.
 */
export interface LintIssue {
  level: 'error' | 'warn';
  id: string;
  message: string;
}

/** Real brands and services. Content must be fictional, so none of these may appear. */
export const REAL_BRANDS = [
  'google',
  'gmail',
  'youtube',
  'tiktok',
  'instagram',
  'facebook',
  'whatsapp',
  'snapchat',
  'discord',
  'roblox',
  'robux',
  'minecraft',
  'fortnite',
  'xbox',
  'playstation',
  'nintendo',
  'apple',
  'iphone',
  'icloud',
  'microsoft',
  'amazon',
  'paypal',
  'netflix',
  'spotify',
  'twitter',
  'openai',
  'chatgpt',
  'claude',
  'gemini',
  'copilot',
  'samsung',
  'android',
  'venmo',
  'cash app',
  'telegram',
  'reddit',
  'twitch',
];

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter((x) => x.trim().length > 0);

function textOf(m: Message): string[] {
  return [m.text, m.lesson, m.scan, m.label, m.from ?? ''];
}

export function lintContent(c: Content): LintIssue[] {
  const issues: LintIssue[] = [];
  const add = (level: LintIssue['level'], id: string, message: string) =>
    issues.push({ level, id, message });

  const seenText = new Map<string, string>();
  for (const m of c.messages) {
    const all = textOf(m).join(' ').toLowerCase();
    for (const b of REAL_BRANDS)
      if (new RegExp(`\\b${b}\\b`).test(all)) add('error', m.id, `mentions a real brand: "${b}"`);
    // Links must be clearly made up: no plain real-world .com/.org/.gov addresses.
    for (const d of all.match(/\b[a-z0-9-]+\.(com|org|gov|edu|net)\b/g) ?? [])
      add('warn', m.id, `real-looking domain "${d}": prefer an obviously fictional one`);
    // Phone numbers must be the fictional 555 kind, or obviously fake.
    for (const p of all.match(/\b\d{3}[-\s]\d{3}[-\s]\d{4}\b/g) ?? [])
      if (!/\b555\b/.test(p))
        add('error', m.id, `phone number "${p}" isn't a fictional 555 number`);
    for (const s of sentences(m.lesson))
      if (words(s) > 28) add('warn', m.id, `long lesson sentence (${words(s)} words)`);
    const key = m.text.toLowerCase().replace(/\W+/g, '');
    if (seenText.has(key)) add('error', m.id, `same text as ${seenText.get(key)}`);
    seenText.set(key, m.id);
    if (!/[.!?)"”’]$/.test(m.lesson.trim()))
      add('warn', m.id, 'lesson should end with punctuation');
  }

  // Every content sector needs both threats and safe cards, so it's never "shoot everything".
  const bySector = new Map<string, Message[]>();
  for (const m of c.messages) bySector.set(m.sector, [...(bySector.get(m.sector) ?? []), m]);
  for (const [sector, list] of bySector) {
    const threats = list.filter((m) => m.threat).length;
    const share = threats / list.length;
    if (share > 0.8 || share < 0.3)
      add('warn', sector, `threat share is ${Math.round(share * 100)}% (aim for 30–80%)`);
  }

  // Quiz questions should each link to a concept that cards teach.
  const concepts = new Set(c.messages.map((m) => m.concept));
  for (const q of c.quiz)
    if (!concepts.has(q.concept) && !['alignment'].includes(q.concept))
      add('warn', q.id, `quiz concept "${q.concept}" has no cards`);
  return issues;
}
