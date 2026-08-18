export const FIELD_W = 1280;
export const FIELD_H = 720;

export const DT = 1 / 120;

export const COLORS = {
  bg: "#0b0e14",
  p1: "#3ae7c4",
  p2: "#ff5c8a",
  ball: "#f2f5f7",
  obstacle: "#ffb454",
  net: "#243044",
  primary: "#e6edf3",
  secondary: "#8a94a6",
};

export const PADDLE_W = 16;
export const PADDLE_H = 110;
export const PADDLE_HALF = 55;
export const PADDLE_SPEED = 720;
export const PADDLE_MIN_CY = 55;
export const PADDLE_MAX_CY = 665;
export const LEFT_X0 = 48;
export const LEFT_X1 = 64;
export const RIGHT_X0 = 1216;
export const RIGHT_X1 = 1232;

export const BALL_R = 11;
export const SERVE_SPEED = 520;
export const SPEED_CAP = 980;
export const SPEED_MULT = 1.04;
export const SPIN_MAX = 900;
export const SPIN_PADDLE_GAIN = 0.85;
export const SPIN_HALF_LIFE = 0.8;

export const OB_HW = 10;
export const OB_HH = 70;
export const OB_PERIOD = 3.6;
export const OB_AMP = 80;
export const OB_ROT_DEG = 60; // deg/s
// Base centers
export const OB_A_BASE = { cx: 490, cy: 220, sign: 1 };
export const OB_B_BASE = { cx: 790, cy: 500, sign: -1 };

export const COUNTDOWN_TIME = 1.0;

export const WIN_SCORE = 11;
export const WIN_MARGIN = 2;

export const AI_SPEED = 560;
export const AI_DEADZONE = 10;
export const AI_REACT = 0.12;

export const TRAIL_SECONDS = 0.13;
export const TRAIL_MAX = Math.max(2, Math.round(TRAIL_SECONDS / DT));

export const MONO = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
