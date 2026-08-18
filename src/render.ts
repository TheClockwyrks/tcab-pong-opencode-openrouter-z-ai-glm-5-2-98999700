import {
  BALL_R, COLORS, FIELD_H, FIELD_W, MONO, OB_HH, OB_HW, PADDLE_H, PADDLE_W,
} from "./constants";
import { MATCHOVER_ITEMS, PAUSE_ITEMS, TITLE_ITEMS } from "./game";
import type { State } from "./types";

const C = COLORS;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawNet(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = C.net;
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 18]);
  ctx.beginPath();
  ctx.moveTo(640, 8);
  ctx.lineTo(640, 712);
  ctx.stroke();
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, cx: number, cy: number, theta: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(theta);
  ctx.shadowColor = C.obstacle;
  ctx.shadowBlur = 22;
  ctx.fillStyle = C.obstacle;
  roundRect(ctx, -OB_HW, -OB_HH, OB_HW * 2, OB_HH * 2, 6);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawPaddle(ctx: CanvasRenderingContext2D, x0: number, cy: number, color: string): void {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.fillStyle = color;
  roundRect(ctx, x0, cy - PADDLE_H / 2, PADDLE_W, PADDLE_H, 6);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawTrail(ctx: CanvasRenderingContext2D, s: State): void {
  const t = s.trail;
  if (t.length < 2) return;
  const n = t.length;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = C.ball;
  ctx.shadowColor = C.ball;
  for (let i = 1; i < n; i++) {
    const f = i / (n - 1); // 0 oldest .. 1 newest
    const alpha = Math.pow(f, 1.4) * 0.55;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = BALL_R * 2 * (0.25 + 0.75 * f);
    ctx.shadowBlur = 10 * f;
    ctx.beginPath();
    ctx.moveTo(t[i - 1].x, t[i - 1].y);
    ctx.lineTo(t[i].x, t[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, s: State): void {
  const b = s.ball;
  ctx.save();
  ctx.shadowColor = C.ball;
  ctx.shadowBlur = 20;
  ctx.fillStyle = C.ball;
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(b.x - 3, b.y - 3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawField(ctx: CanvasRenderingContext2D, s: State): void {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  drawNet(ctx);
  for (const o of s.obstacles) drawObstacle(ctx, o.cx, o.cy, o.theta);
  drawPaddle(ctx, 48, s.paddles.left.cy, C.p1);
  drawPaddle(ctx, 1216, s.paddles.right.cy, C.p2);
  drawTrail(ctx, s);
  if (!s.ball.held || s.screen === "countdown") drawBall(ctx, s);
  else if (s.screen !== "title" && s.screen !== "howto") drawBall(ctx, s);
}

function drawHUD(ctx: CanvasRenderingContext2D, s: State): void {
  ctx.save();
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  ctx.font = `700 76px ${MONO}`;
  ctx.fillStyle = C.p1;
  ctx.shadowColor = C.p1;
  ctx.shadowBlur = 14;
  ctx.fillText(String(s.score.p1), 520, 40);
  ctx.fillStyle = C.p2;
  ctx.shadowColor = C.p2;
  ctx.fillText(String(s.score.p2), 760, 40);
  ctx.shadowBlur = 0;
  ctx.textAlign = "left";
  ctx.font = `600 20px ${MONO}`;
  ctx.fillStyle = C.secondary;
  ctx.fillText(s.mode.toUpperCase(), 24, 24);
  ctx.restore();
}

function drawMenuList(
  ctx: CanvasRenderingContext2D,
  items: string[],
  index: number,
  cy: number,
  gap: number,
): void {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `600 34px ${MONO}`;
  const startX = 540;
  for (let i = 0; i < items.length; i++) {
    const y = cy + i * gap;
    const sel = i === index;
    if (sel) {
      ctx.fillStyle = C.p1;
      ctx.shadowColor = C.p1;
      ctx.shadowBlur = 16;
      ctx.fillText("▶", startX - 36, y);
    } else {
      ctx.fillStyle = C.secondary;
      ctx.shadowBlur = 0;
    }
    ctx.fillText(items[i], startX, y);
  }
  ctx.restore();
}

function drawTitle(ctx: CanvasRenderingContext2D, s: State): void {
  ctx.save();
  ctx.fillStyle = "rgba(11,14,20,0.72)";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 120px ${MONO}`;
  ctx.fillStyle = C.primary;
  ctx.shadowColor = C.p1;
  ctx.shadowBlur = 30;
  ctx.fillText("CAROM", 640, 220);
  ctx.shadowBlur = 0;
  ctx.font = `600 26px ${MONO}`;
  ctx.fillStyle = C.secondary;
  ctx.fillText("NEON PADDLE DUEL", 640, 300);
  drawMenuList(ctx, TITLE_ITEMS, s.menuIndex, 400, 64);
  ctx.font = `500 18px ${MONO}`;
  ctx.fillStyle = C.secondary;
  ctx.fillText("↑/↓ SELECT   ENTER CONFIRM", 640, 640);
  ctx.restore();
}

function drawHowto(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = "rgba(11,14,20,0.92)";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 56px ${MONO}`;
  ctx.fillStyle = C.primary;
  ctx.shadowColor = C.p1;
  ctx.shadowBlur = 20;
  ctx.fillText("HOW TO PLAY", 640, 110);
  ctx.shadowBlur = 0;
  ctx.textAlign = "left";
  ctx.font = `500 24px ${MONO}`;
  const lines = [
    ["SOLO", "W/S or ↑/↓ move your paddle   ·   P or ESC pause   ·   M mute"],
    ["VERSUS", "P1: W/S     P2: ↑/↓     P or ESC pause     M mute"],
    ["", ""],
    ["SERVE", "Ball launches after a short countdown. First to 11, win by 2."],
    ["SPIN", "Moving your paddle at impact curves the ball's flight."],
    ["OBSTACLES", "Two rotating bars bank the ball — read the angles."],
  ];
  let y = 200;
  for (const [k, v] of lines) {
    ctx.fillStyle = C.p1;
    ctx.fillText(k, 220, y);
    ctx.fillStyle = C.primary;
    ctx.fillText(v, 420, y);
    y += 56;
  }
  ctx.textAlign = "center";
  ctx.font = `500 18px ${MONO}`;
  ctx.fillStyle = C.secondary;
  ctx.fillText("ESC / ENTER BACK", 640, 660);
  ctx.restore();
}

function drawCountdown(ctx: CanvasRenderingContext2D, s: State): void {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const pulse = 0.5 + 0.5 * Math.sin(s.simTime * 8);
  ctx.font = `800 64px ${MONO}`;
  ctx.fillStyle = C.primary;
  ctx.globalAlpha = 0.6 + 0.4 * pulse;
  ctx.shadowColor = C.ball;
  ctx.shadowBlur = 18;
  ctx.fillText("READY", 640, 300);
  ctx.restore();
}

function drawPaused(ctx: CanvasRenderingContext2D, s: State): void {
  ctx.save();
  ctx.fillStyle = "rgba(11,14,20,0.78)";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 72px ${MONO}`;
  ctx.fillStyle = C.primary;
  ctx.shadowColor = C.p1;
  ctx.shadowBlur = 22;
  ctx.fillText("PAUSED", 640, 240);
  ctx.shadowBlur = 0;
  drawMenuList(ctx, PAUSE_ITEMS, s.pauseIndex, 360, 60);
  ctx.font = `500 18px ${MONO}`;
  ctx.fillStyle = C.secondary;
  ctx.fillText("↑/↓ SELECT   ENTER CONFIRM   ESC RESUME", 640, 600);
  ctx.restore();
}

function drawMatchover(ctx: CanvasRenderingContext2D, s: State): void {
  ctx.save();
  ctx.fillStyle = "rgba(11,14,20,0.85)";
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const winnerColor = s.winner === "left" ? C.p1 : C.p2;
  const winnerLabel = s.mode === "solo"
    ? (s.winner === "left" ? "YOU WIN" : "AI WINS")
    : (s.winner === "left" ? "PLAYER 1 WINS" : "PLAYER 2 WINS");
  ctx.font = `800 80px ${MONO}`;
  ctx.fillStyle = winnerColor;
  ctx.shadowColor = winnerColor;
  ctx.shadowBlur = 26;
  ctx.fillText(winnerLabel, 640, 230);
  ctx.shadowBlur = 0;
  ctx.font = `600 44px ${MONO}`;
  ctx.fillStyle = C.primary;
  ctx.fillText(`${s.score.p1}  -  ${s.score.p2}`, 640, 320);
  drawMenuList(ctx, MATCHOVER_ITEMS, s.matchoverIndex, 410, 60);
  ctx.font = `500 18px ${MONO}`;
  ctx.fillStyle = C.secondary;
  ctx.fillText("↑/↓ SELECT   ENTER CONFIRM", 640, 600);
  ctx.restore();
}

function drawDebug(ctx: CanvasRenderingContext2D, s: State): void {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = `500 15px ${MONO}`;
  const b = s.ball;
  const lines = [
    `screen: ${s.screen}  mode: ${s.mode}`,
    `score: ${s.score.p1} - ${s.score.p2}  winner: ${s.winner ?? "-"}`,
    `simTime: ${s.simTime.toFixed(3)}s  muted: ${s.muted}`,
    `L paddle: cy=${s.paddles.left.cy.toFixed(1)} vy=${s.paddles.left.vy.toFixed(1)}`,
    `R paddle: cy=${s.paddles.right.cy.toFixed(1)} vy=${s.paddles.right.vy.toFixed(1)}`,
    `ball: x=${b.x.toFixed(1)} y=${b.y.toFixed(1)} held=${b.held}`,
    `  vx=${b.vx.toFixed(1)} vy=${b.vy.toFixed(1)} spd=${Math.hypot(b.vx, b.vy).toFixed(1)}`,
    `  spin=${b.spin.toFixed(1)}`,
    `obA: cx=${s.obstacles[0].cx.toFixed(0)} cy=${s.obstacles[0].cy.toFixed(0)} th=${s.obstacles[0].theta.toFixed(2)}`,
    `obB: cx=${s.obstacles[1].cx.toFixed(0)} cy=${s.obstacles[1].cy.toFixed(0)} th=${s.obstacles[1].theta.toFixed(2)}`,
  ];
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(FIELD_W - 360, 8, 352, lines.length * 18 + 16);
  ctx.fillStyle = "#9be8ff";
  let y = 16;
  for (const ln of lines) {
    ctx.fillText(ln, FIELD_W - 350, y);
    y += 18;
  }
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, s: State): void {
  // background
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);

  const liveField = s.screen === "countdown" || s.screen === "playing" || s.screen === "paused" || s.screen === "matchover";
  if (liveField) {
    drawField(ctx, s);
    drawHUD(ctx, s);
  } else {
    // title / howto: show dimmed field furniture behind
    drawField(ctx, s);
  }

  switch (s.screen) {
    case "title": drawTitle(ctx, s); break;
    case "howto": drawHowto(ctx); break;
    case "countdown": drawCountdown(ctx, s); break;
    case "paused": drawPaused(ctx, s); break;
    case "matchover": drawMatchover(ctx, s); break;
    default: break;
  }

  if (s.debugOverlay) drawDebug(ctx, s);
}
