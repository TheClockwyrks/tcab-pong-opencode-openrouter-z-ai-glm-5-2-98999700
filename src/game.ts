import {
  DT,
  PADDLE_MAX_CY,
  PADDLE_MIN_CY,
} from "./constants";
import {
  beginMatch, clamp, freshState, resetState, serveBall,
  stepSim, updateObstaclePoses,
} from "./sim";
import type { State } from "./types";

export type AudioCue = "paddle" | "bounce" | "point";

export interface GameHooks {
  play: (cue: AudioCue) => void;
}

const TITLE_ITEMS = ["SOLO", "VERSUS", "HOW TO PLAY"];
const PAUSE_ITEMS = ["RESUME", "RESTART", "QUIT TO MENU"];
const MATCHOVER_ITEMS = ["PLAY AGAIN", "MENU"];

export class Game {
  state: State;
  held = new Set<string>();
  private hooks: GameHooks;
  private accum = 0;
  private lastTs = 0;

  constructor(hooks: GameHooks) {
    this.hooks = hooks;
    this.state = freshState(0xc4a70d);
    updateObstaclePoses(this.state);
  }

  inputView() {
    return { held: (c: string) => this.held.has(c) };
  }

  // -------- real-time loop --------
  frame(ts: number): void {
    if (!this.lastTs) this.lastTs = ts;
    let elapsed = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (elapsed > 0.25) elapsed = 0.25; // avoid spiral after tab switch
    if (this.state.autoStep) {
      this.accum += elapsed;
      let steps = 0;
      while (this.accum >= DT && steps < 600) {
        stepSim(this.state, this.inputView(), 1);
        this.dispatchAudio();
        this.accum -= DT;
        steps++;
      }
    } else {
      // manual stepping: still consume events from any manual steps taken via API
      this.dispatchAudio();
    }
  }

  private dispatchAudio(): void {
    const e = this.state.events;
    if (e.paddle) { e.paddle = 0; this.hooks.play("paddle"); }
    if (e.bounce) { e.bounce = 0; this.hooks.play("bounce"); }
    if (e.point) { e.point = 0; this.hooks.play("point"); }
  }

  // -------- keyboard --------
  onKeyDown(code: string): void {
    if (this.held.has(code)) {
      // already held; still allow one-shot repeat? No, one-shots fire once.
      return;
    }
    this.held.add(code);
    this.handleOneShot(code);
  }

  onKeyUp(code: string): void {
    this.held.delete(code);
  }

  private handleOneShot(code: string): void {
    const s = this.state;
    if (code === "KeyM") {
      s.muted = !s.muted;
      return;
    }
    if (code === "Backquote") {
      s.debugOverlay = !s.debugOverlay;
      return;
    }
    switch (s.screen) {
      case "title":
        this.menuNav(code, TITLE_ITEMS.length, (i) => {
          if (i === 0) this.beginHumanMatch("solo");
          else if (i === 1) this.beginHumanMatch("versus");
          else s.screen = "howto";
        });
        break;
      case "howto":
        if (code === "Escape" || code === "Enter" || code === "Space") s.screen = "title";
        break;
      case "countdown":
      case "playing":
        if (code === "Escape" || code === "KeyP") {
          s.screen = "paused";
          s.pauseIndex = 0;
        }
        break;
      case "paused":
        this.menuNav(code, PAUSE_ITEMS.length, (i) => this.confirmPause(i));
        if (code === "Escape") this.confirmPause(0);
        break;
      case "matchover":
        this.menuNav(code, MATCHOVER_ITEMS.length, (i) => this.confirmMatchover(i));
        if (code === "Escape") this.confirmMatchover(1);
        break;
    }
  }

  private menuNav(code: string, len: number, confirm: (i: number) => void): void {
    const s = this.state;
    if (code === "ArrowUp" || code === "KeyW") {
      s.menuIndex = (s.menuIndex - 1 + len) % len;
    } else if (code === "ArrowDown" || code === "KeyS") {
      s.menuIndex = (s.menuIndex + 1) % len;
    } else if (code === "Enter" || code === "Space") {
      confirm(s.menuIndex);
    }
  }

  private confirmPause(i: number): void {
    const s = this.state;
    s.menuIndex = 0;
    if (i === 0) {
      s.screen = this.state.ball.held ? "countdown" : "playing";
    } else if (i === 1) {
      this.beginHumanMatch(s.mode);
    } else {
      s.screen = "title";
    }
  }

  private confirmMatchover(i: number): void {
    const s = this.state;
    s.menuIndex = 0;
    if (i === 0) this.beginHumanMatch(s.mode);
    else s.screen = "title";
  }

  private beginHumanMatch(mode: "solo" | "versus"): void {
    beginMatch(this.state, mode, false);
    this.state.autoStep = true;
    this.accum = 0;
  }

  /** Control operations take over paddle control and freeze the obstacle clock,
   * and switch the game to manual stepping so successive API calls are exact. */
  private takeControl(): void {
    this.state.driverControl = true;
    this.state.holdObstacleClock = true;
    this.state.autoStep = false;
    this.accum = 0;
  }

  // -------- public API (window.__carom) --------
  apiReset(options?: { seed?: number }): void {
    resetState(this.state, options?.seed);
    this.held.clear();
    this.accum = 0;
  }

  apiStep(ticks: number): void {
    if (!Number.isInteger(ticks) || ticks < 0) {
      throw new TypeError(`step(ticks) requires a non-negative integer, got ${ticks}`);
    }
    this.state.autoStep = false;
    for (let i = 0; i < ticks; i++) {
      stepSim(this.state, this.inputView(), 1);
      this.dispatchAudio();
    }
  }

  apiSetAutoStep(enabled: boolean): void {
    this.state.autoStep = !!enabled;
    if (enabled) this.accum = 0;
  }

  apiStartMatch(mode: "solo" | "versus"): void {
    beginMatch(this.state, mode, true);
    this.state.autoStep = false;
    this.accum = 0;
  }

  apiServe(): void {
    const s = this.state;
    if (s.screen !== "countdown" && s.screen !== "playing") return;
    this.takeControl();
    if (!s.ball.held) {
      // re-serve: park then launch
      s.ball.x = 640;
      s.ball.y = 360;
      s.ball.vx = 0;
      s.ball.vy = 0;
      s.ball.spin = 0;
      s.trail = [];
    }
    s.ball.held = false;
    s.countdown = 0;
    serveBall(s);
  }

  apiSetScore(p1: number, p2: number): void {
    this.takeControl();
    this.state.score.p1 = p1;
    this.state.score.p2 = p2;
  }

  apiSetPaddle(side: "left" | "right", st: { cy?: number; vy?: number }): void {
    this.takeControl();
    const p = side === "left" ? this.state.paddles.left : this.state.paddles.right;
    if (st.cy !== undefined) {
      p.cy = clamp(st.cy, PADDLE_MIN_CY, PADDLE_MAX_CY);
      p.vy = st.vy ?? 0;
    }
    if (st.vy !== undefined) p.vy = st.vy;
  }

  apiSetBall(index: number, st: { x?: number; y?: number; vx?: number; vy?: number; spin?: number }): void {
    if (index !== 0) return;
    this.takeControl();
    const b = this.state.ball;
    if (st.x !== undefined) b.x = st.x;
    if (st.y !== undefined) b.y = st.y;
    if (st.vx !== undefined) b.vx = st.vx;
    if (st.vy !== undefined) b.vy = st.vy;
    if (st.spin !== undefined) b.spin = st.spin;
    b.held = false;
    this.state.trail = [];
  }

  apiSetAiControl(enabled: boolean): void {
    this.takeControl();
    this.state.aiControl = !!enabled;
  }

  apiSetObstacleClock(t: number): void {
    this.state.obstacleClock = t;
    this.state.holdObstacleClock = true;
    updateObstaclePoses(this.state);
  }

  apiSnapshot(): Record<string, unknown> {
    const s = this.state;
    const b = s.ball;
    const speed = Math.hypot(b.vx, b.vy);
    return {
      version: 1,
      screen: s.screen,
      mode: s.mode,
      score: { p1: s.score.p1, p2: s.score.p2 },
      winner: s.winner,
      muted: s.muted,
      paddles: {
        left: { cy: s.paddles.left.cy, vy: s.paddles.left.vy },
        right: { cy: s.paddles.right.cy, vy: s.paddles.right.vy },
      },
      ball: {
        x: b.x, y: b.y, vx: b.vx, vy: b.vy,
        speed, spin: b.spin, held: b.held,
      },
      obstacles: s.obstacles.map((o) => ({ cx: o.cx, cy: o.cy, theta: o.theta })),
      simTime: s.simTime,
    };
  }
}

export { TITLE_ITEMS, PAUSE_ITEMS, MATCHOVER_ITEMS };
