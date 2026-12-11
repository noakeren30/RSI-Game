import type { Message } from '../../content/schema';

/** Wave 10: where a message arrives. Cards are styled to match. */
export type Channel = 'email' | 'sms' | 'dm' | 'voice' | 'video' | 'chat' | 'agent';

export const CHANNELS: Record<Channel, { label: string; colour: number }> = {
  email: { label: 'EMAIL', colour: 0x05d9e8 },
  sms: { label: 'TEXT', colour: 0x7dff6a },
  dm: { label: 'DM', colour: 0xff2a6d },
  voice: { label: 'VOICE NOTE', colour: 0xf9c80e },
  video: { label: 'VIDEO', colour: 0xff6c11 },
  chat: { label: 'AI CHAT', colour: 0xb14aed },
  agent: { label: 'AGENT LOG', colour: 0x7dff6a },
};

/** The card's channel: set on the card, or worked out from how its text starts. */
export function channelOf(m: Message): Channel {
  if (m.channel) return m.channel;
  const t = m.text.toLowerCase();
  if (/^(email|e-mail)|^urgent|account|log in|password reset/.test(t)) return 'email';
  if (/^(text|sms)|^text from|new number/.test(t)) return 'sms';
  if (/voice|call|phone/.test(t)) return 'voice';
  if (/^video|stream/.test(t)) return 'video';
  if (/^(ai agent|code helper|shopping ai|sandboxed ai|plugin|home|robot)|log:/.test(t))
    return 'agent';
  if (/chat|dm|game chat|post|friend/.test(t)) return 'dm';
  if (m.sector === 'agent-mode') return 'agent';
  if (m.sector === 'strategist') return 'chat';
  if (m.sector === 'social-engine' || m.sector === 'social-signal') return 'dm';
  if (m.sector === 'truth-engine') return 'chat';
  return 'email';
}

// ---------------------------------------------------------------- response choices

export type Response = 'report' | 'block' | 'ignore';
export const RESPONSES: Response[] = ['report', 'block', 'ignore'];

/** The best way to respond to a threat (cards can say otherwise). */
export function bestResponse(m: Message): Response {
  return m.respond ?? 'report';
}

export const RESPONSE_POINTS: Record<'best' | 'ok' | 'bad', number> = {
  best: 500,
  ok: 200,
  bad: 0,
};

export function rateResponse(m: Message, r: Response): 'best' | 'ok' | 'bad' {
  if (r === bestResponse(m)) return 'best';
  return r === 'ignore' ? 'bad' : 'ok';
}

export const RESPONSE_WHY: Record<Response, string> = {
  report:
    'Reporting tells the platform (and a trusted adult, or the people in charge of the AI) so they can stop it for everyone.',
  block: 'Blocking protects you, but nobody else finds out, so it can try the next person.',
  ignore: 'Ignoring it leaves the trap set for someone else, and it may try again.',
};
