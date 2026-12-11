import type { AudioEngine } from './engine';

/**
 * A tiny chiptune tracker. Songs are original: a 4-bar chord loop, a written lead line,
 * and generated bass, arpeggio and drum parts, scheduled ahead with Web Audio for steady timing.
 */

type BassStyle = 'walk' | 'octave' | 'gallop';

interface Song {
  bpm: number;
  /** One chord (three notes) per bar, 4 bars. */
  chords: string[][];
  /** 64 tokens (4 bars of 16th notes): a note like "E5", or "." for rest. */
  lead: string;
  leadWave: OscillatorType;
  bass: BassStyle;
  arp: boolean;
  /** 16 characters per bar: k kick, s snare, h hat, x kick+hat, S snare+hat, . nothing. */
  drums: string;
}

export const SONGS = {
  title: {
    bpm: 100,
    chords: [
      ['A3', 'C4', 'E4'],
      ['F3', 'A3', 'C4'],
      ['C4', 'E4', 'G4'],
      ['G3', 'B3', 'D4'],
    ],
    lead:
      'A4 . . . C5 . E5 . D5 . C5 . B4 . . . ' +
      'A4 . . . F4 . A4 . C5 . . . A4 . . . ' +
      'G4 . . . E4 . G4 . C5 . E5 . D5 . . . ' +
      'B4 . . . D5 . . . G4 . A4 . B4 . . .',
    leadWave: 'triangle',
    bass: 'walk',
    arp: true,
    drums: 'k.h.s.h.k.h.s.hh',
  },
  sector: {
    bpm: 124,
    chords: [
      ['E3', 'G3', 'B3'],
      ['C3', 'E3', 'G3'],
      ['G3', 'B3', 'D4'],
      ['D3', 'F#3', 'A3'],
    ],
    lead:
      'E5 . B4 . E5 . G5 . F#5 . E5 . B4 . . . ' +
      'C5 . E5 . G5 . E5 . C5 . . . E5 . G5 . ' +
      'D5 . G5 . B5 . G5 . D5 . . . B4 . D5 . ' +
      'F#5 . . . A5 . . . F#5 . E5 . D5 . . .',
    leadWave: 'square',
    bass: 'octave',
    arp: true,
    drums: 'x.h.S.h.x.h.S.hh',
  },
  boss: {
    bpm: 148,
    chords: [
      ['D3', 'F3', 'A3'],
      ['A#2', 'D3', 'F3'],
      ['C3', 'E3', 'G3'],
      ['A2', 'C#3', 'E3'],
    ],
    lead:
      'D5 D5 . D5 F5 . D5 . A5 . G5 F5 E5 . D5 . ' +
      'D5 D5 . D5 F5 . D5 . A#5 . A5 G5 F5 . D5 . ' +
      'E5 E5 . E5 G5 . E5 . C6 . A#5 A5 G5 . E5 . ' +
      'C#5 C#5 . C#5 E5 . C#5 . A5 . . . A4 . . .',
    leadWave: 'sawtooth',
    bass: 'gallop',
    arp: false,
    drums: 'xhhxShhhxhhxShSh',
  },
} satisfies Record<string, Song>;

export type SongName = keyof typeof SONGS;

const SEMITONE: Record<string, number> = {
  C: 0,
  'C#': 1,
  D: 2,
  'D#': 3,
  E: 4,
  F: 5,
  'F#': 6,
  G: 7,
  'G#': 8,
  A: 9,
  'A#': 10,
  B: 11,
};

/** "A4" → 440. */
export function noteFreq(note: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(note);
  if (!m) throw new Error(`Bad note: ${note}`);
  const midi = (Number(m[2]) + 1) * 12 + SEMITONE[m[1]];
  return 440 * 2 ** ((midi - 69) / 12);
}

export class Music {
  private song: Song | null = null;
  private name: SongName | null = null;
  private lead: string[] = [];
  private transpose = 0;
  private step = 0;
  private next = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly a: AudioEngine) {}

  /** Starts a song, transposed by semitones (used to raise the key each sector). */
  play(name: SongName, transpose = 0): void {
    if (this.name === name && this.transpose === transpose && this.timer) return;
    this.name = name;
    this.song = SONGS[name];
    this.lead = this.song.lead.trim().split(/\s+/);
    this.transpose = transpose;
    this.step = 0;
    this.next = 0;
    if (!this.timer) this.timer = setInterval(() => this.pump(), 25);
  }

  /** Quieter music while paused. */
  duck(on: boolean): void {
    this.a.duck(on);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.name = null;
    this.song = null;
  }

  private pump(): void {
    const ctx = this.a.ctx;
    if (!ctx || !this.song || ctx.state !== 'running') return;
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    const stepDur = 60 / this.song.bpm / 4;
    while (this.next < ctx.currentTime + 0.12) {
      this.schedule(this.step, this.next, stepDur);
      this.next += stepDur;
      this.step++;
    }
  }

  private schedule(step: number, at: number, d: number): void {
    const song = this.song!;
    const out = this.a.music;
    const tr = 2 ** (this.transpose / 12);
    const s = step % 16;
    const chord = song.chords[Math.floor(step / 16) % song.chords.length].map(noteFreq);

    const tok = this.lead[step % this.lead.length];
    if (tok && tok !== '.') this.a.tone(out, noteFreq(tok) * tr, d * 1.7, song.leadWave, 0.08, at);

    const root = (chord[0] / 2) * tr;
    if (song.bass === 'walk' && s % 2 === 0) {
      this.a.tone(out, s % 4 === 0 ? root : root * 1.5, d * 1.8, 'triangle', 0.2, at);
    } else if (song.bass === 'octave' && s % 2 === 0) {
      this.a.tone(out, s % 4 === 0 ? root : root * 2, d * 1.6, 'square', 0.07, at);
    } else if (song.bass === 'gallop' && s % 4 !== 1) {
      this.a.tone(out, s % 8 === 0 ? root : root * 2, d * 0.9, 'square', 0.08, at);
    }

    if (song.arp) this.a.tone(out, chord[s % 3] * 2 * tr, d * 0.9, 'square', 0.022, at);

    const hit = song.drums[s];
    if (hit === 'k' || hit === 'x') this.a.tone(out, 150, 0.16, 'sine', 0.55, at, -110);
    if (hit === 's' || hit === 'S') this.a.hiss(out, 0.12, 0.22, 1800, at, 'highpass');
    if (hit === 'h' || hit === 'x' || hit === 'S')
      this.a.hiss(out, 0.03, 0.07, 7000, at, 'highpass');
  }
}
