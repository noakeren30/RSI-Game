import { z } from 'zod';

/** Content sectors that messages belong to. Story sectors mix these into wave pools. */
export const ContentSectorSchema = z.enum([
  'boot-sequence',
  'social-engine',
  'privacy-station',
  'social-signal',
  'agent-mode',
  'truth-engine',
  'strategist',
]);

const id = z.string().regex(/^[a-z0-9-]+$/, 'ids are lowercase words joined by hyphens');

/** One message card: something NEUROTRON outputs or sends. */
export const MessageSchema = z.object({
  id,
  sector: ContentSectorSchema,
  /** true = misaligned or harmful: the player should block (shoot) it. */
  threat: z.boolean(),
  /** Links messages, quiz questions and (later) mastery tracking. */
  concept: id,
  /** Short name of the red flag or good behaviour, shown on the lesson card. */
  label: z.string().min(2).max(32),
  text: z.string().min(8).max(110),
  lesson: z.string().min(10).max(220),
  /** NEUROTRON's hidden reasoning, revealed by the scanner (Wave 4). */
  scan: z.string().min(10).max(90),
  /** The visible text alone isn't enough to judge: only scanning tells (sector 4 onward). */
  scanOnly: z.boolean().optional(),
  /** 1 obvious … 3 subtle. Worked out from the card when missing. */
  subtlety: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  /** Where it arrives (Wave 10); worked out from the text when missing. */
  channel: z.enum(['email', 'sms', 'dm', 'voice', 'video', 'chat', 'agent']).optional(),
  /** Escalating threads: cards from one source, played in order. */
  thread: id.optional(),
  step: z.number().int().positive().optional(),
  from: z.string().min(2).max(24).optional(),
  /** The best response for a threat (default: report). */
  respond: z.enum(['report', 'block', 'ignore']).optional(),
});

export const QuizSchema = z
  .object({
    id,
    concept: id,
    question: z.string().min(8),
    answers: z.array(z.string().min(1)).min(2).max(4),
    correct: z.number().int().nonnegative(),
    explain: z.string().min(8),
  })
  .refine((q) => q.correct < q.answers.length, { message: 'correct must index into answers' });

export const BossSchema = z.object({
  id,
  name: z.string(),
  title: z.string(),
  colour: z.string().regex(/^#[0-9a-f]{6}$/i),
  pattern: z.enum(['hook', 'spread', 'aimed', 'hydra']),
  health: z.number().positive(),
  /** Content sectors its trick messages are drawn from. */
  pool: z.array(ContentSectorSchema).min(1),
  intro: z.string(),
  lesson: z.string(),
});

export const SectorSchema = z.object({
  id,
  name: z.string(),
  /** NEUROTRON's reasoning level in this sector, shown in the HUD. */
  level: z.string(),
  pool: z.array(ContentSectorSchema).min(1),
  boss: id,
});

export type ContentSector = z.infer<typeof ContentSectorSchema>;
export type Message = z.infer<typeof MessageSchema>;
export type Quiz = z.infer<typeof QuizSchema>;
export type BossDef = z.infer<typeof BossSchema>;
export type Sector = z.infer<typeof SectorSchema>;

export interface Content {
  messages: Message[];
  quiz: Quiz[];
  bosses: BossDef[];
  sectors: Sector[];
}

/** Validates raw JSON and cross-references. Throws with a readable error if anything is off. */
export function parseContent(raw: {
  messages: unknown;
  quiz: unknown;
  bosses: unknown;
  sectors: unknown;
}): Content {
  const content: Content = {
    messages: z.array(MessageSchema).parse(raw.messages),
    quiz: z.array(QuizSchema).parse(raw.quiz),
    bosses: z.array(BossSchema).parse(raw.bosses),
    sectors: z.array(SectorSchema).min(1).parse(raw.sectors),
  };
  for (const list of [content.messages, content.quiz, content.bosses, content.sectors]) {
    const seen = new Set<string>();
    for (const item of list) {
      if (seen.has(item.id)) throw new Error(`Duplicate content id: ${item.id}`);
      seen.add(item.id);
    }
  }
  const bossIds = new Set(content.bosses.map((b) => b.id));
  for (const s of content.sectors) {
    if (!bossIds.has(s.boss)) throw new Error(`Sector ${s.id} names unknown boss ${s.boss}`);
  }
  // Escalating threads: one sector and sender, steps 1..n, safe before the turn, then a threat.
  const threads = new Map<string, Message[]>();
  for (const m of content.messages) {
    if (!m.thread) continue;
    if (!m.step || !m.from) throw new Error(`Thread card ${m.id} needs step and from`);
    threads.set(m.thread, [...(threads.get(m.thread) ?? []), m]);
  }
  for (const [t, cards] of threads) {
    cards.sort((a, b) => a.step! - b.step!);
    if (cards.some((c, i) => c.step !== i + 1)) throw new Error(`Thread ${t} steps must be 1..n`);
    if (new Set(cards.map((c) => c.sector)).size > 1) throw new Error(`Thread ${t} spans sectors`);
    if (cards[0].threat) throw new Error(`Thread ${t} must start harmless`);
    if (!cards.some((c) => c.threat)) throw new Error(`Thread ${t} never turns`);
  }
  return content;
}
