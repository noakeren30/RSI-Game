import type { RunRecord } from '../playtest/recorder';
import { runStats } from '../playtest/report';

export interface DevHooks {
  goToWave(n: number): void;
  bossNow(): void;
  set(lives: number, takeover: number): void;
  givePower(kind: string): void;
  copyReport(): Promise<boolean>;
  copyJson(): Promise<boolean>;
}

export interface DevSnapshot {
  fps: number;
  state: string;
  run: RunRecord | null;
  lives: number | null;
  takeover: number | null;
}

/** The dev / playtest panel is on in dev builds, or in any build with ?debug in the URL. */
export const devPanelEnabled = (): boolean =>
  import.meta.env.DEV || new URLSearchParams(location.search).has('debug');

/**
 * Stats overlay plus debug controls, toggled with the ` key. Only reads and changes
 * local game state.
 */
export class DevPanel {
  private readonly el = document.createElement('aside');
  private readonly stats: HTMLElement;

  constructor(hooks: DevHooks) {
    this.el.className = 'devpanel';
    this.el.setAttribute('aria-label', 'Developer and playtest panel');
    this.el.hidden = true;
    this.el.innerHTML = `
      <p class="devhead">PLAYTEST PANEL <span>\` to hide</span></p>
      <pre class="devstats"></pre>
      <div class="devrow"><label>Wave <input id="dv-wave" type="number" min="1" max="30" value="1"></label><button id="dv-go">Go</button><button id="dv-boss">Boss now</button></div>
      <div class="devrow"><label>Lives <input id="dv-lives" type="number" min="1" max="6" value="3"></label><label>Takeover <input id="dv-take" type="number" min="0" max="99" step="5" value="0"></label><button id="dv-set">Set</button></div>
      <div class="devrow"><select id="dv-power" aria-label="Power-up"><option>rapid</option><option>power</option><option>bubble</option><option>hitl</option><option>patch</option><option>killswitch</option><option>factcheck</option></select><button id="dv-give">Give</button></div>
      <div class="devrow"><button id="dv-report">Copy report</button><button id="dv-json">Copy JSON</button></div>`;
    document.body.append(this.el);
    this.stats = this.el.querySelector('.devstats')!;
    const num = (id: string) => Number((this.el.querySelector(`#${id}`) as HTMLInputElement).value);
    const click = (id: string, fn: (b: HTMLButtonElement) => void) => {
      const b = this.el.querySelector<HTMLButtonElement>(`#${id}`)!;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        fn(b);
        b.blur();
      });
    };
    const flash = async (b: HTMLButtonElement, p: Promise<boolean>) => {
      const label = b.textContent;
      b.textContent = (await p) ? 'Copied!' : 'Copy failed';
      setTimeout(() => (b.textContent = label), 1400);
    };
    click('dv-go', () => hooks.goToWave(num('dv-wave')));
    click('dv-boss', () => hooks.bossNow());
    click('dv-set', () => hooks.set(num('dv-lives'), num('dv-take')));
    click('dv-give', () =>
      hooks.givePower((this.el.querySelector('#dv-power') as HTMLSelectElement).value),
    );
    click('dv-report', (b) => flash(b, hooks.copyReport()));
    click('dv-json', (b) => flash(b, hooks.copyJson()));
    // Keys typed into the panel's inputs must not fly the ship.
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
  }

  toggle(): void {
    this.el.hidden = !this.el.hidden;
  }

  get visible(): boolean {
    return !this.el.hidden;
  }

  update(s: DevSnapshot): void {
    if (this.el.hidden) return;
    const lines = [`fps        ${s.fps}`, `state      ${s.state}`];
    if (s.lives !== null) lines.push(`lives      ${s.lives}   takeover ${s.takeover}%`);
    if (s.run) {
      const st = runStats(s.run);
      const pct = (n: number | null) => (n === null ? '–' : `${Math.round(n * 100)}%`);
      const l = s.run.livesLost;
      lines.push(
        `run time   ${Math.round(s.run.seconds)} s   wave ${s.run.wave}`,
        `accuracy   ${pct(st.accuracy)}  (${s.run.hits}/${s.run.shots})`,
        `right call ${pct(st.correctCalls)}   blocked ${pct(st.blockRate)}`,
        `decision   ${st.avgDecision === null ? '–' : st.avgDecision.toFixed(1) + ' s'}`,
        `lives lost drone ${l.drone} boss ${l.boss} safe ${l.blockedSafe}`,
        `mistakes   ${s.run.safeBlocked} safe blocked, ${s.run.threatsMissed} missed`,
      );
    } else lines.push('no run being recorded');
    this.stats.textContent = lines.join('\n');
  }
}

/** Copies text, with a fallback for browsers without the async clipboard. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
