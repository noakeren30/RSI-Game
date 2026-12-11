/**
 * Wave 15: the campy announcer and read-aloud, using the browser's own speech synthesis.
 * It runs on the device; nothing is sent anywhere by this code. If speech isn't available,
 * everything here quietly does nothing.
 */
const NUMBERS = [
  'ZERO',
  'ONE',
  'TWO',
  'THREE',
  'FOUR',
  'FIVE',
  'SIX',
  'SEVEN',
  'EIGHT',
  'NINE',
  'TEN',
];
export const spellWave = (n: number) => (n <= 10 ? NUMBERS[n] : String(n));

/** Makes card text easier to hear: no URLs read out letter by letter, no emoji. */
export function speakable(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, 'a link')
    .replace(/\b[\w-]+\.(com|net|org|io|co|app|ai|xyz|biz|info)\b\S*/gi, 'a link')
    .replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export class Voice {
  announcer = true;
  readAloud = false;
  muted = false;
  private readonly synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
  private reading = false;

  get available(): boolean {
    return !!this.synth;
  }

  /** "WAVE THREE!" A big, slow, low voice. Skipped while reading a card aloud. */
  /** Wave 18: called with every announcer line, for captions (even when muted). */
  onAnnounce: ((text: string) => void) | null = null;

  announce(text: string): void {
    if (!this.announcer) return;
    this.onAnnounce?.(text);
    if (this.muted || !this.synth || this.reading) return;
    this.speak(text, { pitch: 0.4, rate: 0.85, volume: 1 }, false);
  }

  /** Reads text in a normal voice, replacing anything already being read. */
  read(text: string, force = false): void {
    if ((!this.readAloud && !force) || this.muted || !this.synth) return;
    this.synth.cancel();
    this.reading = true;
    this.speak(speakable(text), { pitch: 1, rate: 0.95, volume: 1 }, true);
  }

  stop(): void {
    this.synth?.cancel();
    this.reading = false;
  }

  private speak(
    text: string,
    o: { pitch: number; rate: number; volume: number },
    reading: boolean,
  ): void {
    if (!this.synth || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.pitch = o.pitch;
    u.rate = o.rate;
    u.volume = o.volume;
    u.lang = 'en';
    if (reading) u.onend = u.onerror = () => (this.reading = false);
    this.synth.speak(u);
  }
}
