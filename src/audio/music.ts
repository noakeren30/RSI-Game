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
  /** Wave 15: a theme per sector. Social Engine: syncopated and funky. */
  social: {
    bpm: 116,
    chords: [
      ['A3', 'C4', 'E4'],
      ['D3', 'F3', 'A3'],
      ['G3', 'B3', 'D4'],
      ['C3', 'E3', 'G3'],
    ],
    lead:
      'A4 . C5 A4 . E5 . D5 C5 . A4 . G4 . A4 . ' +
      'F4 . A4 F4 . D5 . C5 A4 . F4 . E4 . F4 . ' +
      'G4 . B4 G4 . D5 . E5 D5 . B4 . A4 . G4 . ' +
      'C5 . . E5 . G5 . E5 C5 . . . G4 . . .',
    leadWave: 'square',
    bass: 'walk',
    arp: true,
    drums: 'k.hsk.h.k.hsk.hh',
  },
  /** Privacy Station: sneaky, tiptoeing staccato. */
  privacy: {
    bpm: 120,
    chords: [
      ['E3', 'G3', 'B3'],
      ['C3', 'E3', 'G3'],
      ['A2', 'C3', 'E3'],
      ['B2', 'D#3', 'F#3'],
    ],
    lead:
      'E5 . . G5 . . B4 . E5 . . G5 . A5 . . ' +
      'E5 . . G5 . . C5 . E5 . . G5 . B5 . . ' +
      'A4 . . C5 . . E5 . A5 . . G5 . E5 . . ' +
      'F#5 . D#5 . B4 . . . F#4 . A4 . B4 . . .',
    leadWave: 'triangle',
    bass: 'walk',
    arp: true,
    drums: 'k..hs..hk.k.s.h.',
  },
  /** Social Signal: bouncy, poppy, a little too catchy. */
  signal: {
    bpm: 126,
    chords: [
      ['C4', 'E4', 'G4'],
      ['G3', 'B3', 'D4'],
      ['A3', 'C4', 'E4'],
      ['F3', 'A3', 'C4'],
    ],
    lead:
      'E5 . E5 . G5 . E5 . D5 . C5 . D5 . E5 . ' +
      'D5 . D5 . B4 . D5 . G5 . . . D5 . . . ' +
      'C5 . E5 . A5 . G5 . E5 . C5 . E5 . A4 . ' +
      'F5 . E5 . D5 . C5 . A4 . C5 . . . . .',
    leadWave: 'square',
    bass: 'octave',
    arp: true,
    drums: 'k.hsk.hsk.hsk.hS',
  },
  /** Truth Engine: glitchy, fast arpeggios. */
  truth: {
    bpm: 134,
    chords: [
      ['D3', 'F3', 'A3'],
      ['A#2', 'D3', 'F3'],
      ['F3', 'A3', 'C4'],
      ['C3', 'E3', 'G3'],
    ],
    lead:
      'D5 F5 A5 . D5 F5 A5 . C6 . A5 . F5 . D5 . ' +
      'D5 F5 A#5 . D5 F5 A#5 . D6 . A#5 . F5 . D5 . ' +
      'C5 F5 A5 . C5 F5 A5 . C6 . A5 . F5 . C5 . ' +
      'C5 E5 G5 . C5 E5 G5 . E5 . . . G4 . . .',
    leadWave: 'sawtooth',
    bass: 'gallop',
    arp: true,
    drums: 'x.hSx.hhxhhSx.SS',
  },
  /** Agent Mode: driving eighth notes. */
  agent: {
    bpm: 132,
    chords: [
      ['C3', 'E3', 'G3'],
      ['A#2', 'D3', 'F3'],
      ['F3', 'A3', 'C4'],
      ['G3', 'B3', 'D4'],
    ],
    lead:
      'C5 . G4 . C5 . E5 . G5 . E5 . C5 . G4 . ' +
      'A#4 . F4 . A#4 . D5 . F5 . D5 . A#4 . F4 . ' +
      'A4 . C5 . F5 . A5 . G5 . F5 . C5 . A4 . ' +
      'B4 . D5 . G5 . . . D5 . B4 . G4 . . .',
    leadWave: 'square',
    bass: 'octave',
    arp: true,
    drums: 'x.h.S.h.x.x.S.hh',
  },
  /** Strategist: minor and tense, it's thinking ten moves ahead. */
  strategist: {
    bpm: 128,
    chords: [
      ['F#3', 'A3', 'C#4'],
      ['D3', 'F#3', 'A3'],
      ['B2', 'D3', 'F#3'],
      ['C#3', 'F3', 'G#3'],
    ],
    lead:
      'F#5 . . F#5 C#5 . . A4 F#4 . A4 . C#5 . . . ' +
      'D5 . . D5 A4 . . F#4 D4 . F#4 . A4 . . . ' +
      'B4 . . B4 F#4 . . D5 F#5 . D5 . B4 . . . ' +
      'C#5 . F5 . G#5 . F5 . C#5 . . . G#4 . . .',
    leadWave: 'sawtooth',
    bass: 'gallop',
    arp: true,
    drums: 'x..hS.h.x.xhS.hh',
  },
  /** Singularity: big and epic for the last sector. */
  singularity: {
    bpm: 140,
    chords: [
      ['D3', 'F#3', 'A3'],
      ['B2', 'D3', 'F#3'],
      ['G3', 'B3', 'D4'],
      ['A3', 'C#4', 'E4'],
    ],
    lead:
      'D5 . . . A5 . . . F#5 . E5 . D5 . A4 . ' +
      'B4 . . . F#5 . . . D5 . C#5 . B4 . F#4 . ' +
      'G4 . B4 . D5 . G5 . F#5 . G5 . A5 . B5 . ' +
      'A5 . . . . . E5 . C#5 . E5 . A5 . . .',
    leadWave: 'square',
    bass: 'octave',
    arp: true,
    drums: 'xhhhShhhxhxhShSS',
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
  /** NEUROTRON Ω's own boss theme. */
  omega: {
    bpm: 156,
    chords: [
      ['E3', 'G3', 'B3'],
      ['C3', 'E3', 'G3'],
      ['D3', 'F#3', 'A3'],
      ['B2', 'D#3', 'F#3'],
    ],
    lead:
      'E5 E5 G5 E5 B5 . E5 . D6 . B5 A5 G5 . E5 . ' +
      'C5 C5 E5 C5 G5 . C5 . B5 . G5 F#5 E5 . C5 . ' +
      'D5 D5 F#5 D5 A5 . D5 . C6 . A5 G5 F#5 . D5 . ' +
      'B4 B4 D#5 B4 F#5 . B4 . A5 . F#5 . D#5 . B4 .',
    leadWave: 'sawtooth',
    bass: 'gallop',
    arp: true,
    drums: 'xhSxShxSxhSxSSSS',
  },
  /** High-score entry: a bright little loop. */
  hiscore: {
    bpm: 112,
    chords: [
      ['C4', 'E4', 'G4'],
      ['A3', 'C4', 'E4'],
      ['F3', 'A3', 'C4'],
      ['G3', 'B3', 'D4'],
    ],
    lead:
      'C5 . E5 . G5 . C6 . . . G5 . E5 . . . ' +
      'A4 . C5 . E5 . A5 . . . E5 . C5 . . . ' +
      'F4 . A4 . C5 . F5 . . . A5 . G5 . F5 . ' +
      'G5 . . . B4 . D5 . G5 . . . . . . .',
    leadWave: 'triangle',
    bass: 'walk',
    arp: true,
    drums: 'k...s...k.k.s...',
  },
} satisfies Record<string, Song>;

export type SongName = keyof typeof SONGS;

/** Wave 15: each sector has its own theme, by sector id. */
const SECTOR_SONGS: Record<string, SongName> = {
  'boot-sequence': 'sector',
  'social-engine': 'social',
  'privacy-station': 'privacy',
  'social-signal': 'signal',
  'truth-engine': 'truth',
  'agent-mode': 'agent',
  strategist: 'strategist',
  singularity: 'singularity',
};
/** NEUROTRON Ω has its own boss theme. */
export function bossSong(id: string): SongName {
  return id === 'neurotron-omega' ? 'omega' : 'boss';
}
export function sectorSong(sectorId: string): SongName {
  return SECTOR_SONGS[sectorId] ?? 'sector';
}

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
  /**
   * Wave 15: 0–1. Layers come in as the action builds: arpeggio from 0.3, full drums from
   * 0.55, and a low lead double from 0.85. Menus play at 1.
   */
  intensity = 1;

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

    if (tok && tok !== '.' && this.intensity >= 0.85)
      this.a.tone(out, (noteFreq(tok) / 2) * tr, d * 1.5, 'triangle', 0.06, at);

    if (song.arp && this.intensity >= 0.3)
      this.a.tone(out, chord[s % 3] * 2 * tr, d * 0.9, 'square', 0.022, at);

    const full = this.intensity >= 0.55;
    const hit = song.drums[s];
    if (hit === 'k' || hit === 'x') this.a.tone(out, 150, 0.16, 'sine', 0.55, at, -110);
    if (full && (hit === 's' || hit === 'S')) this.a.hiss(out, 0.12, 0.22, 1800, at, 'highpass');
    if (full && (hit === 'h' || hit === 'x' || hit === 'S'))
      this.a.hiss(out, 0.03, 0.07, 7000, at, 'highpass');
  }
}
