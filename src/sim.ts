import {
  AI_DEADZONE, AI_REACT, AI_SPEED, BALL_R, COUNTDOWN_TIME, DT,
  LEFT_X0, LEFT_X1, OB_AMP, OB_A_BASE, OB_B_BASE, OB_HH, OB_HW, OB_PERIOD,
  OB_ROT_DEG, PADDLE_HALF, PADDLE_MAX_CY, PADDLE_MIN_CY, PADDLE_SPEED,
  RIGHT_X0, RIGHT_X1, SERVE_SPEED, SPEED_CAP, SPEED_MULT, SPIN_HALF_LIFE,
  SPIN_MAX, SPIN_PADDLE_GAIN, TRAIL_MAX, WIN_MARGIN, WIN_SCORE,
} from "./constants";
import type { Obstacle, State } from "./types";

export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function updateObstaclePoses(s: State): void {
  const t = s.obstacleClock;
  const w = (2 * Math.PI) / OB_PERIOD;
  const sinw = Math.sin(w * t);
  const theta = (((OB_ROT_DEG * t) % 360) * Math.PI) / 180;
  for (const ob of s.obstacles) {
    ob.cx = ob.baseCx;
    ob.cy = ob.baseCy + ob.sign * OB_AMP * sinw;
    ob.theta = theta;
  }
}

export function freshState(seed: number): State {
  const s: State = {
    screen: "title",
    mode: "solo",
    score: { p1: 0, p2: 0 },
    winner: null,
    muted: false,
    paddles: {
      left: { cy: 360, vy: 0 },
      right: { cy: 360, vy: 0 },
    },
    ball: { x: 640, y: 360, vx: 0, vy: 0, spin: 0, held: true },
    obstacles: [
      { cx: OB_A_BASE.cx, cy: OB_A_BASE.cy, theta: 0, baseCx: OB_A_BASE.cx, baseCy: OB_A_BASE.cy, sign: OB_A_BASE.sign },
      { cx: OB_B_BASE.cx, cy: OB_B_BASE.cy, theta: 0, baseCx: OB_B_BASE.cx, baseCy: OB_B_BASE.cy, sign: OB_B_BASE.sign },
    ],
    obstacleClock: 0,
    simTime: 0,
    countdown: COUNTDOWN_TIME,
    serveDir: -1,
    trail: [],
    driverControl: false,
    aiControl: false,
    holdObstacleClock: false,
    autoStep: true,
    menuIndex: 0,
    pauseIndex: 0,
    matchoverIndex: 0,
    debugOverlay: false,
    events: { paddle: 0, bounce: 0, point: 0 },
    aiTargetY: 360,
    aiReactTimer: 0,
    seed,
    rng: makeRng(seed),
  };
  return s;
}

export function resetState(s: State, seed?: number): void {
  const newSeed = seed ?? s.seed;
  const next = freshState(newSeed);
  next.muted = s.muted;
  next.debugOverlay = s.debugOverlay;
  next.autoStep = false; // reset switches to manual stepping
  Object.assign(s, next);
  s.obstacles = next.obstacles;
  s.paddles = next.paddles;
  s.score = next.score;
  s.trail = next.trail;
  s.events = next.events;
  s.rng = next.rng;
  s.screen = "title";
  updateObstaclePoses(s);
}

export function beginMatch(s: State, mode: "solo" | "versus", driverControl: boolean): void {
  s.mode = mode;
  s.score = { p1: 0, p2: 0 };
  s.winner = null;
  s.paddles.left.cy = 360;
  s.paddles.left.vy = 0;
  s.paddles.right.cy = 360;
  s.paddles.right.vy = 0;
  s.ball.x = 640;
  s.ball.y = 360;
  s.ball.vx = 0;
  s.ball.vy = 0;
  s.ball.spin = 0;
  s.ball.held = true;
  s.obstacleClock = 0;
  s.simTime = 0;
  s.countdown = COUNTDOWN_TIME;
  s.serveDir = -1; // first serve toward player one
  s.trail = [];
  s.driverControl = driverControl;
  s.aiControl = false;
  s.holdObstacleClock = driverControl;
  s.aiTargetY = 360;
  s.aiReactTimer = 0;
  s.events = { paddle: 0, bounce: 0, point: 0 };
  s.screen = "countdown";
  updateObstaclePoses(s);
}

export function serveBall(s: State): void {
  const angle = (s.rng() * 2 - 1) * (30 * Math.PI) / 180;
  s.ball.vx = s.serveDir * SERVE_SPEED * Math.cos(angle);
  s.ball.vy = SERVE_SPEED * Math.sin(angle);
  s.ball.spin = 0;
  s.ball.held = false;
  s.screen = "playing";
  s.trail = [];
}

/** Returns true if a point was scored this step. */
function checkGoals(s: State): boolean {
  if (s.ball.x > 1280) {
    s.score.p1 += 1;
    s.serveDir = +1; // toward p2 (scored on)
    afterPoint(s);
    return true;
  }
  if (s.ball.x < 0) {
    s.score.p2 += 1;
    s.serveDir = -1; // toward p1 (scored on)
    afterPoint(s);
    return true;
  }
  return false;
}

function afterPoint(s: State): void {
  s.events.point++;
  // win check
  const { p1, p2 } = s.score;
  const win =
    (p1 >= WIN_SCORE || p2 >= WIN_SCORE) && Math.abs(p1 - p2) >= WIN_MARGIN;
  if (win) {
    s.winner = p1 > p2 ? "left" : "right";
    s.screen = "matchover";
    s.matchoverIndex = 0;
    s.ball.held = true;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.trail = [];
  } else {
    s.ball.x = 640;
    s.ball.y = 360;
    s.ball.vx = 0;
    s.ball.vy = 0;
    s.ball.spin = 0;
    s.ball.held = true;
    s.countdown = COUNTDOWN_TIME;
    s.screen = "countdown";
    s.trail = [];
  }
}

function resolveObstacle(s: State, ob: Obstacle): void {
  const { cx, cy, theta } = ob;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const dx = s.ball.x - cx;
  const dy = s.ball.y - cy;
  const lx = dx * cos + dy * sin;
  const ly = -dx * sin + dy * cos;
  const qx = clamp(lx, -OB_HW, OB_HW);
  const qy = clamp(ly, -OB_HH, OB_HH);
  const ddx = lx - qx;
  const ddy = ly - qy;
  const dist = Math.hypot(ddx, ddy);
  if (dist >= BALL_R) return;
  let nlx: number, nly: number;
  if (dist > 1e-9) {
    nlx = ddx / dist;
    nly = ddy / dist;
  } else {
    // inside: least penetration axis
    const penX = OB_HW - Math.abs(lx);
    const penY = OB_HH - Math.abs(ly);
    if (penX < penY) {
      nlx = Math.sign(lx) || 1;
      nly = 0;
    } else {
      nlx = 0;
      nly = Math.sign(ly) || 1;
    }
  }
  const nx = nlx * cos - nly * sin;
  const ny = nlx * sin + nly * cos;
  const vdotn = s.ball.vx * nx + s.ball.vy * ny;
  if (vdotn < 0) {
    s.ball.vx -= 2 * vdotn * nx;
    s.ball.vy -= 2 * vdotn * ny;
    s.events.bounce++;
  }
  // push out: place center one radius off the contact face along world normal
  const wx = cx + (qx * cos - qy * sin);
  const wy = cy + (qx * sin + qy * cos);
  s.ball.x = wx + nx * BALL_R;
  s.ball.y = wy + ny * BALL_R;
}

function resolvePaddle(s: State, side: "left" | "right"): void {
  const p = side === "left" ? s.paddles.left : s.paddles.right;
  const x0 = side === "left" ? LEFT_X0 : RIGHT_X0;
  const x1 = side === "left" ? LEFT_X1 : RIGHT_X1;
  const py0 = p.cy - PADDLE_HALF;
  const py1 = p.cy + PADDLE_HALF;
  const cx = clamp(s.ball.x, x0, x1);
  const cyy = clamp(s.ball.y, py0, py1);
  const dx = s.ball.x - cx;
  const dy = s.ball.y - cyy;
  const dist = Math.hypot(dx, dy);
  if (dist >= BALL_R) return;
  const intoPaddle = side === "left" ? s.ball.vx < 0 : s.ball.vx > 0;
  if (!intoPaddle) {
    // push out without a paddle hit (paddle swept into a moving-away ball)
    if (side === "left") s.ball.x = x1 + BALL_R;
    else s.ball.x = x0 - BALL_R;
    return;
  }
  const offset = clamp((s.ball.y - p.cy) / PADDLE_HALF, -1, 1);
  const theta = offset * ((55 * Math.PI) / 180);
  const curSpeed = Math.hypot(s.ball.vx, s.ball.vy);
  const speed = Math.min(curSpeed * SPEED_MULT, SPEED_CAP);
  const dir = side === "left" ? +1 : -1;
  s.ball.vx = dir * speed * Math.cos(theta);
  s.ball.vy = speed * Math.sin(theta);
  s.ball.spin = clamp(s.ball.spin + p.vy * SPIN_PADDLE_GAIN, -SPIN_MAX, SPIN_MAX);
  s.events.paddle++;
  if (side === "left") s.ball.x = x1 + BALL_R;
  else s.ball.x = x0 - BALL_R;
}

interface InputView {
  held: (code: string) => boolean;
}

export function stepOnce(s: State, input: InputView): void {
  const live = s.screen === "countdown" || s.screen === "playing";
  if (!live) return;
  s.simTime += DT;

  // obstacle clock
  if (!s.holdObstacleClock) {
    s.obstacleClock += DT;
    updateObstaclePoses(s);
  }

  // --- paddles ---
  updatePaddles(s, input);

  // --- ball ---
  if (s.ball.held) {
    s.countdown -= DT;
    if (s.countdown <= 0) {
      serveBall(s);
    }
  } else {
    physicsBall(s);
    if (checkGoals(s)) {
      // point handled; events already recorded
    }
  }
}

function updatePaddles(s: State, input: InputView): void {
  // Left paddle
  if (s.driverControl) {
    // vy is set by caller; just integrate
    movePaddle(s.paddles.left, s.paddles.left.vy);
  } else {
    let v = 0;
    if (s.mode === "solo") {
      if (input.held("KeyW") || input.held("ArrowUp")) v -= PADDLE_SPEED;
      if (input.held("KeyS") || input.held("ArrowDown")) v += PADDLE_SPEED;
    } else {
      if (input.held("KeyW")) v -= PADDLE_SPEED;
      if (input.held("KeyS")) v += PADDLE_SPEED;
    }
    movePaddle(s.paddles.left, v);
  }

  // Right paddle
  if (s.driverControl && !s.aiControl) {
    movePaddle(s.paddles.right, s.paddles.right.vy);
  } else if (s.mode === "solo") {
    // AI controls right paddle
    const v = aiPaddleVelocity(s);
    movePaddle(s.paddles.right, v);
  } else {
    let v = 0;
    if (input.held("ArrowUp")) v -= PADDLE_SPEED;
    if (input.held("ArrowDown")) v += PADDLE_SPEED;
    movePaddle(s.paddles.right, v);
  }
}

function movePaddle(p: { cy: number; vy: number }, intendedVy: number): void {
  const ny = p.cy + intendedVy * DT;
  const clamped = clamp(ny, PADDLE_MIN_CY, PADDLE_MAX_CY);
  p.vy = (clamped - p.cy) / DT;
  p.cy = clamped;
}

function aiPaddleVelocity(s: State): number {
  const ball = s.ball;
  const approaching = ball.vx > 0;
  let target: number;
  if (approaching) {
    s.aiReactTimer -= DT;
    if (s.aiReactTimer <= 0) {
      s.aiTargetY = ball.y;
      s.aiReactTimer = AI_REACT;
    }
    target = s.aiTargetY;
  } else {
    target = 360;
  }
  const diff = target - s.paddles.right.cy;
  if (Math.abs(diff) <= AI_DEADZONE) return 0;
  return Math.sign(diff) * AI_SPEED;
}

function physicsBall(s: State): void {
  const b = s.ball;
  // 1. spin acceleration (perpendicular to travel, preserves speed)
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 1e-6 && b.spin !== 0) {
    const px = -b.vy / speed;
    const py = b.vx / speed;
    b.vx += b.spin * px * DT;
    b.vy += b.spin * py * DT;
    const ns = Math.hypot(b.vx, b.vy);
    if (ns > 1e-6) {
      b.vx = (b.vx / ns) * speed;
      b.vy = (b.vy / ns) * speed;
    }
  }
  // spin decay
  b.spin *= Math.pow(0.5, DT / SPIN_HALF_LIFE);
  // 2. advance
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  // 3. collisions
  // top/bottom walls
  if (b.y < BALL_R) {
    b.y = BALL_R;
    b.vy = -b.vy;
    s.events.bounce++;
  } else if (b.y > 720 - BALL_R) {
    b.y = 720 - BALL_R;
    b.vy = -b.vy;
    s.events.bounce++;
  }
  // obstacles
  resolveObstacle(s, s.obstacles[0]);
  resolveObstacle(s, s.obstacles[1]);
  // paddles
  resolvePaddle(s, "left");
  resolvePaddle(s, "right");
  // record trail
  s.trail.push({ x: b.x, y: b.y });
  if (s.trail.length > TRAIL_MAX) s.trail.shift();
}

export function stepSim(s: State, input: InputView, ticks: number): void {
  for (let i = 0; i < ticks; i++) stepOnce(s, input);
}
