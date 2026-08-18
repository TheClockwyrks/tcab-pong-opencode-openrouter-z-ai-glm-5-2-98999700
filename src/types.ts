export type Screen = "title" | "howto" | "countdown" | "playing" | "paused" | "matchover";

export type Mode = "solo" | "versus";

export interface Paddle {
  cy: number;
  vy: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  held: boolean;
}

export interface Obstacle {
  cx: number;
  cy: number;
  theta: number;
  baseCx: number;
  baseCy: number;
  sign: number; // +1 for A, -1 for B (anti-phase)
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface SimEvents {
  paddle: number;
  bounce: number;
  point: number;
}

export interface State {
  screen: Screen;
  mode: Mode;
  score: { p1: number; p2: number };
  winner: "left" | "right" | null;
  muted: boolean;
  paddles: { left: Paddle; right: Paddle };
  ball: Ball;
  obstacles: Obstacle[];
  obstacleClock: number;
  simTime: number;
  countdown: number;
  serveDir: number; // +1 toward right (p2), -1 toward left (p1)
  trail: TrailPoint[];
  driverControl: boolean;
  aiControl: boolean;
  holdObstacleClock: boolean;
  autoStep: boolean;
  menuIndex: number;
  pauseIndex: number;
  matchoverIndex: number;
  debugOverlay: boolean;
  events: SimEvents;
  aiTargetY: number;
  aiReactTimer: number;
  seed: number;
  rng: () => number;
}
