import { AudioEngine } from "./audio";
import { Game } from "./game";
import { render } from "./render";

const canvas = document.getElementById("game") as HTMLCanvasElement | null;
if (!canvas) throw new Error("canvas not found");
const ctx = canvas.getContext("2d")!;
ctx.imageSmoothingEnabled = true;

const audio = new AudioEngine();
const game = new Game({ play: (cue) => audio.play(cue) });

const GAME_KEYS = new Set([
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "KeyW", "KeyS", "KeyA", "KeyD",
  "Space", "Enter", "Escape", "KeyP", "KeyM", "Backquote",
]);

window.addEventListener("keydown", (e) => {
  if (e.repeat) {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    return;
  }
  if (GAME_KEYS.has(e.code)) {
    e.preventDefault();
    audio.unlock();
    game.onKeyDown(e.code);
  }
});

window.addEventListener("keyup", (e) => {
  if (GAME_KEYS.has(e.code)) {
    e.preventDefault();
    game.onKeyUp(e.code);
  }
});

window.addEventListener("blur", () => {
  game.held.clear();
});

function loop(ts: number): void {
  game.frame(ts);
  render(ctx, game.state);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---- window.__carom debug & automation API ----
const api = {
  version: 1,
  reset: (options?: { seed?: number }) => game.apiReset(options),
  step: (ticks: number) => game.apiStep(ticks),
  setAutoStep: (enabled: boolean) => game.apiSetAutoStep(enabled),
  snapshot: () => game.apiSnapshot(),
  startMatch: (mode: "solo" | "versus") => game.apiStartMatch(mode),
  serve: () => game.apiServe(),
  setScore: (p1: number, p2: number) => game.apiSetScore(p1, p2),
  setPaddle: (side: "left" | "right", st: { cy?: number; vy?: number }) =>
    game.apiSetPaddle(side, st),
  setBall: (
    index: number,
    st: { x?: number; y?: number; vx?: number; vy?: number; spin?: number },
  ) => game.apiSetBall(index, st),
  setAiControl: (enabled: boolean) => game.apiSetAiControl(enabled),
  setObstacleClock: (t: number) => game.apiSetObstacleClock(t),
  keyDown: (code: string) => {
    audio.unlock();
    game.onKeyDown(code);
  },
  keyUp: (code: string) => game.onKeyUp(code),
  press: (code: string) => {
    audio.unlock();
    game.onKeyDown(code);
    game.onKeyUp(code);
  },
};

(window as any).__carom = api;
