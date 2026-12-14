// Interaktives Netz im Hero: Begriffe aus Fachbereich (links) und IT (rechts).
// Der Cursor ist die Schnittstelle: Er verbindet den nächsten Fachbereich- mit dem nächsten IT-Knoten.
import { prefersReducedMotion } from '../utils.js';

const BUSINESS = ['Prozesse', 'Stammdaten', 'Anforderungen', 'Change', 'Testfälle', 'Lieferanten', 'Support', 'Projekte'];
const IT = ['SAP PM', 'SAP Ariba', 'SQL', 'APIs', 'Python', 'Git', 'ITIL 4', 'SAP Fiori'];

const LINK_DISTANCE = 190;
const PULL_RADIUS = 220;

let canvas;
let ctx;
let nodes = [];
let width = 0;
let height = 0;
let dpr = 1;
let running = false;
let frameId = null;
let colors = {};
let autoArea = null;
const pointer = { x: 0, y: 0, active: false, lastMove: 0 };
const pulses = [];

export function initHeroNetwork() {
  canvas = document.querySelector('[data-hero-canvas]');
  if (!canvas || !canvas.getContext) return;
  ctx = canvas.getContext('2d');

  readColors();
  resize();
  createNodes();

  new ResizeObserver(() => { resize(); createNodes(); if (!running) draw(0); }).observe(canvas);
  document.addEventListener('themechange', () => { readColors(); if (!running) draw(0); });

  const hero = canvas.closest('.hero');
  hero.addEventListener('pointermove', onPointer);
  hero.addEventListener('pointerdown', (event) => { onPointer(event); firePulse(); });
  hero.addEventListener('pointerleave', () => { pointer.active = false; });

  if (prefersReducedMotion()) {
    draw(0); // statisches Bild, keine Animation
    return;
  }

  // Nur animieren, wenn der Hero sichtbar ist und der Tab aktiv ist (spart Akku)
  new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}

function readColors() {
  const styles = getComputedStyle(document.documentElement);
  colors = {
    business: styles.getPropertyValue('--color-business').trim(),
    it: styles.getPropertyValue('--color-it').trim(),
    text: styles.getPropertyValue('--color-text-muted').trim(),
    line: styles.getPropertyValue('--color-line').trim()
  };
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/**
 * Verteilt die Knoten so, dass sie den Text nicht verdecken:
 * Desktop – Netz rechts neben dem Namen (Fachbereich-Spalte, dann IT-Spalte).
 * Schmal – Netz als Band oben über dem Text, mit weniger Begriffen.
 */
function createNodes() {
  const isNarrow = width < 900;
  const business = isNarrow ? BUSINESS.slice(0, 5) : BUSINESS;
  const it = isNarrow ? IT.slice(0, 5) : IT;

  // Schmal: Band zwischen Oberkante und Namen, berechnet aus der echten Position des Titels
  const title = canvas.parentElement.querySelector('.hero__title');
  const textTop = title ? title.getBoundingClientRect().top - canvas.getBoundingClientRect().top : height * 0.3;
  const area = isNarrow
    ? { left: width * 0.2, right: width * 0.96, top: 28, bottom: Math.max(textTop - 28, 120) }
    : { left: width * 0.62, right: width * 0.97, top: height * 0.1, bottom: height * 0.9 };
  const mid = (area.left + area.right) / 2;

  const place = (labels, side) => labels.map((label, i) => {
    const t = (i + 0.5) / labels.length;
    const [from, to] = side === 'business' ? [area.left, mid] : [mid, area.right];
    const span = to - from;
    // Zickzack innerhalb der eigenen Hälfte, damit Linien entstehen
    const x = from + span * (i % 2 === 0 ? 0.3 : 0.72) + (Math.random() - 0.5) * span * 0.12;
    const y = area.top + (area.bottom - area.top) * t;
    return {
      label, side,
      homeX: x, homeY: y, x, y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.35,
      glow: 0
    };
  });

  nodes = [...place(business, 'business'), ...place(it, 'it')];
  autoArea = area;
}

function onPointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = event.clientX - rect.left;
  pointer.y = event.clientY - rect.top;
  pointer.active = true;
  pointer.lastMove = performance.now();
}

function firePulse() {
  pulses.push({ born: performance.now() });
}

function start() {
  if (running) return;
  running = true;
  const loop = (time) => {
    draw(time);
    frameId = requestAnimationFrame(loop);
  };
  frameId = requestAnimationFrame(loop);
}

function stop() {
  running = false;
  cancelAnimationFrame(frameId);
}

/** Ohne Maus (Touch, Leerlauf) wandert eine «Schnittstelle» selbstständig über das Netz. */
function bridgePoint(time) {
  const idle = !pointer.active || time - pointer.lastMove > 4000;
  if (!idle) return { x: pointer.x, y: pointer.y, auto: false };
  const t = time / 1000;
  const a = autoArea;
  return {
    x: (a.left + a.right) / 2 + Math.sin(t * 0.45) * (a.right - a.left) * 0.3,
    y: (a.top + a.bottom) / 2 + Math.sin(t * 0.9) * (a.bottom - a.top) * 0.35,
    auto: true
  };
}

function nearest(point, side) {
  let best = null;
  let bestDist = Infinity;
  nodes.forEach((node) => {
    if (node.side !== side) return;
    const d = Math.hypot(node.x - point.x, node.y - point.y);
    if (d < bestDist) { best = node; bestDist = d; }
  });
  return best;
}

function draw(time) {
  ctx.clearRect(0, 0, width, height);
  const t = time / 1000;
  const bridge = bridgePoint(time);

  // 1) Knoten bewegen: sanftes Schweben + Anziehung durch den Cursor
  nodes.forEach((node) => {
    let targetX = node.homeX + Math.cos(t * node.speed + node.phase) * 14;
    let targetY = node.homeY + Math.sin(t * node.speed * 1.3 + node.phase) * 10;
    const d = Math.hypot(bridge.x - node.x, bridge.y - node.y);
    if (d < PULL_RADIUS) {
      const pull = (1 - d / PULL_RADIUS) * 0.25;
      targetX += (bridge.x - node.x) * pull;
      targetY += (bridge.y - node.y) * pull;
    }
    node.x += (targetX - node.x) * 0.08;
    node.y += (targetY - node.y) * 0.08;
    node.glow *= 0.94;
  });

  // 2) Linien innerhalb einer Seite
  ctx.lineWidth = 1;
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      if (a.side !== b.side) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > LINK_DISTANCE) continue;
      ctx.globalAlpha = (1 - d / LINK_DISTANCE) * 0.45;
      ctx.strokeStyle = a.side === 'business' ? colors.business : colors.it;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // 3) Die Brücke: nächster Fachbereich-Knoten → Cursor → nächster IT-Knoten
  const from = nearest(bridge, 'business');
  const to = nearest(bridge, 'it');
  if (from && to) {
    from.glow = 1;
    to.glow = 1;
    const gradient = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
    gradient.addColorStop(0, colors.business);
    gradient.addColorStop(1, colors.it);
    ctx.globalAlpha = bridge.auto ? 0.55 : 0.95;
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(bridge.x, bridge.y, to.x, to.y);
    ctx.stroke();

    // Pulse (bei Klick/Tap) laufen über die Brücke
    for (let i = pulses.length - 1; i >= 0; i -= 1) {
      const progress = (time - pulses[i].born) / 900;
      if (progress > 1) { pulses.splice(i, 1); continue; }
      const p = quadPoint(from, bridge, to, progress);
      ctx.globalAlpha = 1 - progress * 0.5;
      ctx.fillStyle = progress < 0.5 ? colors.business : colors.it;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Schnittstellen-Punkt
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.it;
    ctx.beginPath();
    ctx.arc(bridge.x, bridge.y, bridge.auto ? 3 : 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4) Knoten + Beschriftungen
  const fontSize = width < 900 ? 12 : 14;
  nodes.forEach((node) => {
    const color = node.side === 'business' ? colors.business : colors.it;
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 4 + node.glow * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.55 + node.glow * 0.45;
    ctx.fillStyle = node.glow > 0.3 ? color : colors.text;
    ctx.font = `${node.glow > 0.3 ? 600 : 500} ${fontSize}px "IBM Plex Sans", sans-serif`;
    ctx.textAlign = node.side === 'business' ? 'right' : 'left';
    ctx.fillText(node.label, node.x + (node.side === 'business' ? -10 : 10), node.y + 4);
  });
  ctx.globalAlpha = 1;
}

function quadPoint(a, control, b, t) {
  const inv = 1 - t;
  return {
    x: inv * inv * a.x + 2 * inv * t * control.x + t * t * b.x,
    y: inv * inv * a.y + 2 * inv * t * control.y + t * t * b.y
  };
}
