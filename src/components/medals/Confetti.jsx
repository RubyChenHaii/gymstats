// Confetti.jsx：左下角與右下角噴出的彩花（canvas，不用第三方函式庫）
// 每掛載一次播一場，播完呼叫 onDone；要重播就換 key 重新掛載。不接收任何點擊。
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CONFETTI_STYLE, CONFETTI_COMMON } from "../../data/confettiStyle.js";

const BASE_HEIGHT = 800;
const rand = ([a, b]) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const makeWave = (s, w, h, born) => {
  const k = h / BASE_HEIGHT;
  const out = [];
  for (const side of [1, -1]) { // 1＝左下角往右、-1＝右下角往左
    for (let i = 0; i < s.count; i++) {
      const a = (rand(s.angle) * Math.PI) / 180;
      const v = rand(s.speed) * k * (0.55 + 0.45 * Math.random());
      out.push({
        born, x: side === 1 ? 0 : w, y: h,
        vx: Math.cos(a) * v * side, vy: -Math.sin(a) * v,
        size: rand(s.size), color: pick(s.colors), shape: pick(s.shapes),
        rot: Math.random() * Math.PI * 2, vr: (Math.random() * 2 - 1) * s.spin,
        flip: Math.random() * Math.PI * 2, vf: 4 + Math.random() * 8,
      });
    }
  }
  return out;
};

const draw = (ctx, p) => {
  const z = p.size;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  if (p.shape === "circle") ctx.arc(0, 0, z / 2, 0, Math.PI * 2);
  else if (p.shape === "strip") ctx.rect(-z / 6, -z, z / 3, z * 2);
  else if (p.shape === "star") {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? z * 0.35 : z * 0.8;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  } else ctx.rect(-z / 2, -z / 3, z, z * 0.66);
  ctx.fill();
};

export default function Confetti({ rarity, onDone }) {
  const ref = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const s = CONFETTI_STYLE[rarity] || CONFETTI_STYLE.bronze;
    const canvas = ref.current;
    const ctx = canvas && canvas.getContext("2d");
    const reduced = CONFETTI_COMMON.respectReducedMotion && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!ctx || reduced) { doneRef.current(); return undefined; }

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const total = (s.waves - 1) * s.waveGapMs + s.durationMs;
    let particles = [];
    let launched = 0;
    let t = 0; // 經過時間（ms）；App 切到背景時不會累加
    let last = null;
    let frame = 0;

    const tick = (now) => {
      const ms = last === null ? 0 : Math.min(now - last, 34);
      last = now;
      t += ms;
      const dt = ms / 1000;
      while (launched < s.waves && t >= launched * s.waveGapMs) {
        particles = particles.concat(makeWave(s, w, h, t));
        launched += 1;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const slow = Math.exp(-s.drag * dt);
      for (const p of particles) {
        const age = t - p.born;
        if (age > s.durationMs) continue;
        p.vx *= slow;
        p.vy = p.vy * slow + s.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.flip += p.vf * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (s.durationMs - age) / s.fadeMs));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.flip)); // 紙片翻面
        draw(ctx, p);
        ctx.restore();
      }
      if (t < total) frame = requestAnimationFrame(tick);
      else doneRef.current();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [rarity]);

  const target = document.querySelector("[data-gs-shell-root]") || document.body;
  return createPortal(
    <canvas ref={ref} aria-hidden style={{ position: "fixed", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: CONFETTI_COMMON.zIndex }} />,
    target
  );
}
