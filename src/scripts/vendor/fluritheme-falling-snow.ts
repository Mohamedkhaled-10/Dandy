/*!
 * @fluritheme/falling-snow v1.0.0 | MIT License | https://fluri.xyz/falling-snow/
 * Copyright (c) 2026 František Gejdoš (Fluri, https://fluri.xyz)
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 *
 * Locally vendored v1.0.0 (no promotional badge, zero runtime dependencies, zero network calls).
 * Extended for Dandy Christmas — Winter Rose 2.0 with:
 * - Strict device particle caps & adaptive FPS budget throttling
 * - Three explicit depth bands (background / middle / foreground)
 * - Per-surface depth resolver & controlled MutationObserver
 * - Neutral white/charcoal soft contrast on light Dandy Rose surfaces
 * - Separate cursorStir, brushOff, touchBrush, and localized burstAt() controls
 * - Optional auto-clear timer and full reduced-motion animation halt
 */

export interface FallingSnowOptions {
  root?: HTMLElement;
  /** How much snow, 0.2–1.8. Default 1. */
  amount?: number;
  /** Flake size multiplier, 0.6–1.5. Default 1. */
  size?: number;
  /** Fall speed multiplier, 0.35–1.8. Default 1. */
  speed?: number;
  /** Steady wind, -1 (left) to 1 (right). Default 0. */
  wind?: number;
  /** Optional oscillation around steady wind. Default true. */
  windDrift?: boolean;
  /** "soft" powder flakes, "crystal" six-armed flakes, or "mixed". Default "mixed". */
  style?: 'soft' | 'crystal' | 'mixed';
  /** Pure white snow color (hex). Default #ffffff. */
  color?: string;
  /** Global opacity multiplier, 0.15–1. Default 0.85. */
  opacity?: number;
  /** Explicit 3-layer depth variation toggle. Default true. */
  depthVariation?: boolean;
  /** Hard maximum falling flake count (device profile cap). Default 36. */
  maxFlakes?: number;
  /** Snow settles on real DOM surfaces. Default true. */
  settle?: boolean;
  /** Approved CSS selector for snow accumulation surfaces. */
  surfaces?: string;
  /** Maximum tracked DOM surfaces simultaneously. Default 28. */
  surfaceLimit?: number;
  /** Optional per-surface max pile depth resolver (px). */
  depthResolver?: (el: HTMLElement) => number;
  /** Default deepest pile in pixels, 0–20. Default 10. */
  depth?: number;
  /** Accumulation build-up multiplier, 0.3–2. Default 1. */
  accumulationSpeed?: number;
  /** Snow also piles along the bottom edge of the viewport. Default true. */
  ground?: boolean;
  /** Seconds for settled snow to melt to half, 0 = never. Default 90. */
  melt?: number;
  /** Optional automatic clear interval in seconds, 0 = off. Default 0. */
  autoClearSeconds?: number;
  /** Master interaction flag. Default true. */
  interactive?: boolean;
  /** Cursor gently stirs nearby falling snow. Default true. */
  cursorStir?: boolean;
  /** Fast mouse sweep brushes settled snow piles off. Default true. */
  brushOff?: boolean;
  /** Non-blocking touch brushing on mobile devices. Default true. */
  touchBrush?: boolean;
  /** Pointer interaction radius in CSS pixels (60–180). Default 120. */
  interactionRadius?: number;
  /** Respect prefers-reduced-motion: reduce by disabling continuous animation. Default true. */
  respectReducedMotion?: boolean;
  /** Pause animation loop when tab is hidden. Default true. */
  pauseWhenHidden?: boolean;
  /** Adaptive particle reduction when frame rate drops. Default true. */
  adaptive?: boolean;
  /** Maximum target frames per second (24–60). Default 60. */
  maxFPS?: number;
  /** Canvas z-index. Default 92. */
  zIndex?: number;
}

export interface FallingSnowState {
  flakes: number;
  surfaces: number;
  settled: number;
  paused: boolean;
  reducedMotion: boolean;
  layerCounts: { bg: number; mid: number; fg: number };
  avgFps: number;
}

export interface FallingSnowController {
  gust(strength?: number): void;
  burstAt(clientX: number, clientY: number, strength?: number): void;
  clear(): void;
  refreshSurfaces(): void;
  setAmount(n: number): void;
  update(next: Partial<FallingSnowOptions>): void;
  pause(): void;
  resume(): void;
  destroy(): void;
  getState(): FallingSnowState;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  z: number;
  layer: 0 | 1 | 2;
  vy: number;
  vx: number;
  ph: number;
  sw: number;
  spin: number;
  kind: 0 | 1;
  alpha: number;
  isBurst?: boolean;
  life?: number;
}

interface Pile {
  el: HTMLElement | null;
  cols: Float32Array;
  w: number;
  maxDepth: number;
}

interface BoxOffset {
  w: number;
  dy: number;
  dx: number;
  tw: number;
}

const COL = 4;
const DEFAULT_SURFACES = '[data-christmas-snow-surface]';

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function hexRGB(hex: string): [number, number, number] {
  const m = hex.replace('#', '').match(/^([\da-f]{3}|[\da-f]{6})$/i);
  if (!m) return [255, 255, 255];
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16),
  ];
}

function isDarkSurface(el: Element | null): boolean {
  for (let e = el as HTMLElement | null; e; e = e.parentElement) {
    const bg = getComputedStyle(e).backgroundColor;
    const nums = bg.match(/[\d.]+/g);
    if (nums && (nums.length < 4 || Number(nums[3]) > 0.5)) {
      const [r, g, b] = nums.map(Number);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
    }
  }
  return false;
}

/**
 * Generates pure-white soft powder and crisp 6-armed crystal sprites.
 * Uses ultra-subtle neutral charcoal shadow (not blue or pink) so white snow
 * remains visible on warm ivory / Dandy Rose backgrounds without tinting.
 */
function buildSnowSprites(color: string, dark: boolean): [HTMLCanvasElement, HTMLCanvasElement] {
  const [r, g, b] = hexRGB(color);
  const make = (kind: 0 | 1) => {
    const S = 64;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const x = c.getContext('2d');
    if (!x) return c;
    const m = S / 2;

    if (!dark) {
      x.shadowColor = 'rgba(45, 36, 40, 0.28)';
      x.shadowBlur = 6;
    } else {
      x.shadowColor = 'rgba(255, 255, 255, 0.25)';
      x.shadowBlur = 4;
    }

    if (kind === 0) {
      // Slightly organic layered powder flake
      const gr = x.createRadialGradient(m, m, 0, m, m, m * 0.58);
      gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
      gr.addColorStop(0.5, `rgba(${r},${g},${b},0.9)`);
      gr.addColorStop(0.82, `rgba(${r},${g},${b},0.32)`);
      gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = gr;
      x.beginPath();
      x.arc(m, m, m * 0.58, 0, Math.PI * 2);
      x.fill();
    } else {
      // Natural delicate 6-armed crystal snowflake
      x.strokeStyle = `rgba(${r},${g},${b},0.96)`;
      x.lineCap = 'round';
      x.lineWidth = 2.6;
      const L = m * 0.74;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const cx = Math.cos(a);
        const sy = Math.sin(a);
        x.beginPath();
        x.moveTo(m, m);
        x.lineTo(m + cx * L, m + sy * L);
        for (const t of [0.44, 0.68]) {
          const px = m + cx * L * t;
          const py = m + sy * L * t;
          const bl = L * (0.31 - t * 0.16);
          for (const side of [-1, 1]) {
            const ba = a + side * 0.76;
            x.moveTo(px, py);
            x.lineTo(px + Math.cos(ba) * bl, py + Math.sin(ba) * bl);
          }
        }
        x.stroke();
      }
      x.fillStyle = `rgba(${r},${g},${b},1)`;
      x.beginPath();
      x.arc(m, m, 3.2, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  };
  return [make(0), make(1)];
}

function queryVisibleSurfaces(
  selector: string,
  root: HTMLElement | undefined,
  limit: number
): HTMLElement[] {
  let list: Element[] = [];
  try {
    list = Array.from((root ?? document).querySelectorAll(selector));
  } catch {
    return [];
  }
  const result: HTMLElement[] = [];
  for (const el of list) {
    if (result.length >= limit) break;
    if (!(el instanceof HTMLElement)) continue;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true') continue;
    if (el.closest('[data-ct-snow-ignore]')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 48 || rect.height < 16) continue;
    result.push(el);
  }
  return result;
}

export function createFallingSnow(options: FallingSnowOptions = {}): FallingSnowController {
  const o: Required<
    Omit<FallingSnowOptions, 'root' | 'depthResolver'>
  > & {
    root?: HTMLElement;
    depthResolver?: (el: HTMLElement) => number;
  } = {
    root: options.root,
    depthResolver: options.depthResolver,
    amount: options.amount ?? 1,
    size: options.size ?? 1,
    speed: options.speed ?? 1,
    wind: options.wind ?? 0,
    windDrift: options.windDrift ?? true,
    style: options.style ?? 'mixed',
    color: options.color ?? '#ffffff',
    opacity: options.opacity ?? 0.85,
    depthVariation: options.depthVariation ?? true,
    maxFlakes: clamp(Math.round(options.maxFlakes ?? 34), 0, 48),
    settle: options.settle ?? true,
    surfaces: options.surfaces ?? DEFAULT_SURFACES,
    surfaceLimit: clamp(Math.round(options.surfaceLimit ?? 28), 0, 40),
    depth: clamp(options.depth ?? 10, 0, 20),
    accumulationSpeed: clamp(options.accumulationSpeed ?? 1, 0.3, 2.0),
    ground: options.ground ?? true,
    melt: clamp(options.melt ?? 90, 0, 300),
    autoClearSeconds: clamp(options.autoClearSeconds ?? 0, 0, 600),
    interactive: options.interactive ?? true,
    cursorStir: options.cursorStir ?? true,
    brushOff: options.brushOff ?? true,
    touchBrush: options.touchBrush ?? true,
    interactionRadius: clamp(options.interactionRadius ?? 120, 60, 180),
    respectReducedMotion: options.respectReducedMotion ?? true,
    pauseWhenHidden: options.pauseWhenHidden ?? true,
    adaptive: options.adaptive ?? true,
    maxFPS: clamp(options.maxFPS ?? 60, 24, 60),
    zIndex: options.zIndex ?? 92,
  };

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-fluri', 'dandy-snow-overlay');
  canvas.className = 'ct-snow-canvas';
  Object.assign(canvas.style, {
    position: o.root ? 'absolute' : 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: String(o.zIndex),
    contain: 'strict',
  });

  const host = o.root ?? document.body;
  if (o.root && getComputedStyle(o.root).position === 'static') {
    o.root.style.position = 'relative';
  }
  host.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  let reducedMotion = Boolean(o.respectReducedMotion && reducedMotionQuery?.matches);

  let width = 0;
  let height = 0;
  let rafId = 0;
  let lastTs = 0;
  let paused = false;
  let destroyed = false;
  let clock = 0;
  let gust = 0;
  let lastScan = -9;
  let lastRelax = 0;
  let lastDarkCheck = 0;
  let lastAutoClear = 0;
  let avgFps = 60;
  let adaptiveScale = 1;
  let slowFrameStreak = 0;

  let dark = isDarkSurface(o.root ?? document.body);
  let sprites = buildSnowSprites(o.color, dark);
  let flakes: Flake[] = [];
  const piles = new Map<HTMLElement, Pile>();
  const ground: Pile = { el: null, cols: new Float32Array(0), w: 0, maxDepth: o.depth };
  let targets: HTMLElement[] = [];
  const boxCache = new WeakMap<HTMLElement, BoxOffset>();

  const ptr = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0, isTouch: false };
  const listenOn: EventTarget = o.root ?? window;

  function getOrigin(): { x: number; y: number } {
    if (!o.root) return { x: 0, y: 0 };
    const r = o.root.getBoundingClientRect();
    return { x: r.left, y: r.top };
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = o.root ? o.root.clientWidth : window.innerWidth;
    height = o.root ? o.root.clientHeight : window.innerHeight;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function targetFlakeCount(): number {
    if (reducedMotion || o.maxFlakes <= 0) return 0;
    const areaFactor = clamp((width * height) / 920000, 0.55, 1.25);
    const desired = Math.round(o.maxFlakes * clamp(o.amount, 0.2, 1.8) * areaFactor * adaptiveScale);
    return clamp(desired, 0, o.maxFlakes);
  }

  function createFlake(spawnTop: boolean, forcedLayer?: 0 | 1 | 2): Flake {
    // 3 explicit depth bands: 0=background (38%), 1=middle (42%), 2=foreground (20%)
    let layer: 0 | 1 | 2 = forcedLayer ?? 1;
    if (forcedLayer === undefined) {
      if (!o.depthVariation) {
        layer = 1;
      } else {
        const roll = Math.random();
        layer = roll < 0.38 ? 0 : roll < 0.8 ? 1 : 2;
      }
    }

    const z =
      layer === 0 ? rand(0.12, 0.36) : layer === 1 ? rand(0.42, 0.72) : rand(0.78, 1.0);
    const sizeScale = clamp(o.size, 0.6, 1.5);
    const kind: 0 | 1 =
      o.style === 'soft'
        ? 0
        : o.style === 'crystal'
          ? layer === 0
            ? 0
            : 1
          : layer === 2 && Math.random() < 0.58
            ? 1
            : layer === 1 && Math.random() < 0.22
              ? 1
              : 0;

    const baseR =
      layer === 0
        ? rand(1.1, 2.0)
        : layer === 1
          ? rand(2.1, 3.4)
          : rand(3.5, 4.9);

    return {
      x: rand(-20, width + 20),
      y: spawnTop ? rand(-36, -6) : rand(-20, height),
      r: baseR * sizeScale * (kind === 1 ? 1.38 : 1),
      z,
      layer,
      vy: (18 + z * 48) * clamp(o.speed, 0.35, 1.8) * rand(0.84, 1.16),
      vx: 0,
      ph: rand(0, Math.PI * 2),
      sw: rand(6, 20) * (0.45 + z * 0.75),
      spin: rand(-0.9, 0.9),
      kind,
      alpha: layer === 0 ? rand(0.32, 0.52) : layer === 1 ? rand(0.58, 0.82) : rand(0.78, 0.96),
    };
  }

  function fillFlakes() {
    const wanted = targetFlakeCount();
    const regularCount = flakes.filter((f) => !f.isBurst).length;
    if (regularCount < wanted) {
      for (let i = regularCount; i < wanted; i++) {
        flakes.push(createFlake(false));
      }
    } else if (regularCount > wanted) {
      let toDrop = regularCount - wanted;
      for (let i = flakes.length - 1; i >= 0 && toDrop > 0; i--) {
        if (!flakes[i].isBurst) {
          flakes.splice(i, 1);
          toDrop--;
        }
      }
    }
  }

  function getBoxOf(el: HTMLElement, r: DOMRect): BoxOffset {
    let cached = boxCache.get(el);
    if (!cached || Math.abs(cached.w - r.width) > 1) {
      cached = { w: r.width, dy: 0, dx: 0, tw: r.width };
      const cs = getComputedStyle(el);
      const isBoxy =
        el.tagName === 'IMG' ||
        el.tagName === 'HEADER' ||
        el.tagName === 'FOOTER' ||
        el.tagName === 'ARTICLE' ||
        el.tagName === 'SECTION' ||
        !/rgba?\([^)]*,\s*0\)|transparent/.test(cs.backgroundColor) ||
        parseFloat(cs.borderTopWidth) > 0 ||
        cs.boxShadow !== 'none';
      if (!isBoxy) {
        try {
          const range = document.createRange();
          range.selectNodeContents(el);
          const rects = range.getClientRects();
          const t = rects[0] ?? range.getBoundingClientRect();
          if (t.height > 0) {
            cached.dy = Math.max(0, t.top - r.top) + parseFloat(cs.fontSize) * 0.1;
            cached.dx = Math.max(0, t.left - r.left);
            cached.tw = Math.max(40, Math.min(r.width - cached.dx, t.width));
          }
        } catch {
          // Keep full bounding box fallback
        }
      }
      boxCache.set(el, cached);
    }
    return cached;
  }

  function getMaxDepthFor(el: HTMLElement): number {
    if (o.depthResolver) {
      return clamp(o.depthResolver(el), 0, 20);
    }
    return o.depth;
  }

  function ensurePile(el: HTMLElement, w: number): Pile {
    const colCount = Math.max(2, Math.ceil(w / COL) + 1);
    const maxDepth = getMaxDepthFor(el);
    let pile = piles.get(el);
    if (!pile) {
      pile = { el, cols: new Float32Array(colCount), w, maxDepth };
      piles.set(el, pile);
    } else {
      pile.maxDepth = maxDepth;
      if (pile.cols.length !== colCount) {
        const prev = pile.cols;
        const next = new Float32Array(colCount);
        for (let i = 0; i < colCount; i++) {
          next[i] = prev[Math.min(prev.length - 1, Math.floor((i / colCount) * prev.length))];
        }
        pile.cols = next;
        pile.w = w;
      }
    }
    return pile;
  }

  function scanSurfaces() {
    if (!o.settle || o.surfaceLimit <= 0) {
      targets = [];
      piles.clear();
      return;
    }
    targets = queryVisibleSurfaces(o.surfaces, o.root, o.surfaceLimit);
    const targetSet = new Set(targets);
    for (const el of Array.from(piles.keys())) {
      if (!el.isConnected || !targetSet.has(el)) {
        piles.delete(el);
      }
    }
  }

  function deposit(pile: Pile, colIdx: number, mass: number) {
    const maxD = pile.maxDepth;
    if (maxD <= 0.4) return;
    const len = pile.cols.length;
    const scaled = mass * o.accumulationSpeed;
    for (let k = -4; k <= 4; k++) {
      const idx = colIdx + k;
      if (idx < 0 || idx >= len) continue;
      // Softly taper pile thickness at left & right edges for organic mounding
      const edgeDist = Math.min(idx, len - 1 - idx) * COL;
      const cap = maxD * clamp(edgeDist / 22, 0.14, 1);
      // Tiny deterministic-feeling ridge variation avoids flat uniform stripes
      const organic = 0.88 + ((idx * 37) % 10) * 0.025;
      const add = scaled * 0.28 * organic * Math.exp(-(k * k) / 5.2);
      pile.cols[idx] = Math.min(cap, pile.cols[idx] + add);
    }
  }

  function relaxAndMelt(pile: Pile, dt: number) {
    const cols = pile.cols;
    const len = cols.length;
    if (len < 3) return;
    const snap = cols.slice();
    for (let i = 1; i < len - 1; i++) {
      cols[i] = snap[i] * 0.62 + (snap[i - 1] + snap[i + 1]) * 0.19;
    }
    cols[0] = Math.min(snap[0], cols[1] * 0.52);
    cols[len - 1] = Math.min(snap[len - 1], cols[len - 2] * 0.52);
    if (o.melt > 0) {
      const factor = Math.pow(0.5, dt / o.melt);
      for (let i = 0; i < len; i++) {
        cols[i] = cols[i] * factor - 0.002;
      }
    }
    for (let i = 0; i < len; i++) {
      if (cols[i] < 0) cols[i] = 0;
    }
  }

  function kickPowder(x: number, y: number, vx: number, count: number) {
    const maxTotal = o.maxFlakes + 16;
    const clampedCount = Math.min(count, 10);
    for (let i = 0; i < clampedCount && flakes.length < maxTotal; i++) {
      const f = createFlake(true, 2);
      f.x = x + rand(-8, 8);
      f.y = y - rand(1, 5);
      f.r = rand(1.1, 2.5) * clamp(o.size, 0.6, 1.5);
      f.kind = 0;
      f.vx = vx * rand(0.28, 0.72) + rand(-34, 34);
      f.vy = -rand(28, 78);
      f.alpha = rand(0.6, 0.92);
      f.isBurst = true;
      f.life = rand(1.1, 2.1);
      flakes.push(f);
    }
  }

  function brushPile(pile: Pile, left: number, top: number, dt: number) {
    const canBrush = ptr.isTouch ? o.touchBrush : o.brushOff;
    if (!canBrush) return;
    const speed = Math.hypot(ptr.vx, ptr.vy);
    const minSpeed = ptr.isTouch ? 85 : 105;
    if (speed < minSpeed) return;

    const ci = Math.round((ptr.x - left) / COL);
    if (ci < -2 || ci > pile.cols.length + 1) return;
    const localH = pile.cols[clamp(ci, 0, pile.cols.length - 1)];
    if (ptr.y < top - localH - 16 || ptr.y > top + 10) return;

    let removed = 0;
    for (let k = -5; k <= 5; k++) {
      const idx = ci + k;
      if (idx < 0 || idx >= pile.cols.length) continue;
      const weight = 1 - Math.abs(k) / 6;
      const take = pile.cols[idx] * Math.min(1, dt * 15 * weight);
      pile.cols[idx] = pile.cols[idx] - take;
      removed += take;
    }
    if (removed > 0.35) {
      kickPowder(ptr.x, top - localH, ptr.vx, Math.min(5, Math.ceil(removed / 2)));
    }
  }

  function drawPile(pile: Pile, left: number, top: number) {
    if (!ctx) return;
    const cols = pile.cols;
    const len = cols.length;
    let hasSnow = false;
    for (let i = 0; i < len; i++) {
      if (cols[i] > 0.55) {
        hasSnow = true;
        break;
      }
    }
    if (!hasSnow) return;

    ctx.beginPath();
    ctx.moveTo(left, top + 0.5);
    for (let i = 0; i < len; i++) {
      const x = left + i * COL;
      const y = top - cols[i];
      if (i === 0) {
        ctx.lineTo(x, y);
      } else {
        const px = left + (i - 1) * COL;
        const py = top - cols[i - 1];
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      }
    }
    ctx.lineTo(left + (len - 1) * COL, top + 0.5);
    ctx.closePath();
    ctx.fill();

    // Crisp but ultra-subtle neutral contour so pure white snow reads cleanly on warm ivory
    if (!dark) {
      const prevShadow = ctx.shadowColor;
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(117, 102, 109, 0.22)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.shadowColor = prevShadow;
    }
  }

  function renderFrame(dt: number) {
    if (!ctx) return;
    clock += dt;

    if (dt > 0) {
      const instantFps = 1 / dt;
      avgFps = avgFps * 0.9 + instantFps * 0.1;
      if (o.adaptive) {
        if (instantFps < 34) {
          slowFrameStreak++;
          if (slowFrameStreak > 12 && adaptiveScale > 0.55) {
            adaptiveScale = Math.max(0.55, adaptiveScale - 0.15);
            slowFrameStreak = 0;
            fillFlakes();
          }
        } else {
          slowFrameStreak = Math.max(0, slowFrameStreak - 1);
          if (instantFps > 52 && adaptiveScale < 1) {
            adaptiveScale = Math.min(1, adaptiveScale + 0.04);
          }
        }
      }
    }

    const org = getOrigin();
    ctx.clearRect(0, 0, width, height);

    if (o.autoClearSeconds > 0 && clock - lastAutoClear > o.autoClearSeconds) {
      lastAutoClear = clock;
      api.clear();
    }

    if (clock - lastScan > 1.4) {
      lastScan = clock;
      scanSurfaces();
      fillFlakes();
    }

    if (clock - lastDarkCheck > 4) {
      lastDarkCheck = clock;
      const nextDark = isDarkSurface(o.root ?? document.body);
      if (nextDark !== dark) {
        dark = nextDark;
        sprites = buildSnowSprites(o.color, dark);
      }
    }

    gust *= Math.pow(0.32, dt);
    const sp = clamp(o.speed, 0.35, 1.8);
    const driftWave = o.windDrift
      ? Math.sin(clock * 0.22) * 12 + Math.sin(clock * 0.06 + 1.2) * 8
      : 0;
    const wind = (clamp(o.wind, -1, 1) * 58 + driftWave + gust * 190) * sp;

    ptr.vx *= Math.pow(0.025, dt);
    ptr.vy *= Math.pow(0.025, dt);

    const liveSurfaces: Array<{ p: Pile; left: number; top: number }> = [];
    if (o.settle) {
      for (const el of targets) {
        if (!el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        const b = getBoxOf(el, rect);
        const top = rect.top + b.dy - org.y;
        const left = rect.left + b.dx - org.x;
        if (top < -48 || top > height + 24 || b.tw < 40) continue;
        const pile = ensurePile(el, b.tw);
        if (pile.maxDepth > 0.4) {
          liveSurfaces.push({ p: pile, left, top });
        }
      }
    }

    if (o.ground && o.settle) {
      const groundCols = Math.ceil(width / COL) + 1;
      ground.maxDepth = clamp(Math.round(o.depth * 1.15), 0, 18);
      if (ground.cols.length !== groundCols) {
        const next = new Float32Array(groundCols);
        next.set(ground.cols.subarray(0, Math.min(groundCols, ground.cols.length)));
        ground.cols = next;
      }
    }

    const radius = o.interactionRadius;
    const radiusSq = radius * radius;
    const wanted = targetFlakeCount();

    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      if (f.isBurst && f.life !== undefined) {
        f.life -= dt;
        if (f.life <= 0) {
          flakes.splice(i, 1);
          continue;
        }
      }

      const prevY = f.y;
      f.vx *= Math.pow(0.24, dt);

      if (o.interactive && o.cursorStir && ptr.x > -900) {
        const dx = f.x - ptr.x;
        const dy = f.y - ptr.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < radiusSq) {
          const factor = (1 - Math.sqrt(d2) / radius) * (0.35 + f.z * 0.75);
          f.vx += ptr.vx * factor * dt * 1.85;
          f.y += ptr.vy * factor * dt * 0.2;
        }
      }

      const sway = Math.cos(clock * (0.65 + f.z * 0.65) + f.ph) * f.sw;
      f.x += (wind * (0.3 + f.z * 0.7) + sway + f.vx) * dt;
      const targetVy = (18 + f.z * 48) * sp;
      f.vy += (targetVy - f.vy) * Math.min(1, dt * 1.6);
      f.y += f.vy * dt;

      if (f.x < -30) f.x += width + 60;
      else if (f.x > width + 30) f.x -= width + 60;

      let landed = false;
      if (!f.isBurst && o.settle && f.z > 0.38 && f.vy > 0) {
        for (const s of liveSurfaces) {
          if (f.x < s.left || f.x > s.left + s.p.w) continue;
          const ci = Math.round((f.x - s.left) / COL);
          const surfaceTop = s.top - (s.p.cols[ci] ?? 0);
          if (prevY <= surfaceTop + 1 && f.y >= surfaceTop) {
            deposit(s.p, ci, f.r * 2.5);
            landed = true;
            break;
          }
        }
        if (!landed && o.ground) {
          const ci = Math.round(f.x / COL);
          if (ci >= 0 && ci < ground.cols.length && f.y >= height - ground.cols[ci]) {
            deposit(ground, ci, f.r * 1.75);
            landed = true;
          }
        }
      }

      if (landed || f.y > height + 16) {
        if (f.isBurst || flakes.length > wanted) {
          flakes.splice(i, 1);
        } else {
          Object.assign(f, createFlake(true, f.layer));
        }
        continue;
      }

      const sprite = sprites[f.kind];
      const drawSize = f.r * 2 * (f.kind === 1 ? 1.4 : 1.68);
      const lifeAlpha = f.isBurst && f.life !== undefined ? clamp(f.life, 0, 1) : 1;
      ctx.globalAlpha = clamp(f.alpha * o.opacity * lifeAlpha, 0.08, 1);
      if (f.kind === 1) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(clock * f.spin * 0.55);
        ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, f.x - drawSize / 2, f.y - drawSize / 2, drawSize, drawSize);
      }
    }

    ctx.globalAlpha = 1;

    if (o.settle) {
      const relaxNow = clock - lastRelax > 0.22;
      const relaxDt = clock - lastRelax;
      if (relaxNow) lastRelax = clock;

      const [r, g, b] = hexRGB(o.color);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.shadowColor = dark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(45, 36, 40, 0.22)';
      ctx.shadowBlur = dark ? 5 : 6;
      ctx.shadowOffsetY = dark ? 0 : 1.5;

      for (const s of liveSurfaces) {
        if (o.interactive && ptr.x > -900) brushPile(s.p, s.left, s.top, dt);
        if (relaxNow) relaxAndMelt(s.p, relaxDt);
        drawPile(s.p, s.left, s.top);
      }

      if (o.ground) {
        if (o.interactive && ptr.x > -900) brushPile(ground, 0, height, dt);
        if (relaxNow) relaxAndMelt(ground, relaxDt);
        drawPile(ground, 0, height);
      }

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      if (relaxNow) {
        for (const p of piles.values()) {
          if (!liveSurfaces.some((s) => s.p === p)) relaxAndMelt(p, relaxDt);
        }
      }
    }
  }

  const minStep = 1000 / o.maxFPS - 1;
  function loop(ts: number) {
    if (paused || destroyed || reducedMotion) return;
    rafId = requestAnimationFrame(loop);
    if (ts - lastTs < minStep) return;
    const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
    lastTs = ts;
    renderFrame(dt);
  }

  function startLoop() {
    if (paused || destroyed || reducedMotion) return;
    cancelAnimationFrame(rafId);
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!o.interactive || paused || reducedMotion) return;
    const org = getOrigin();
    const x = e.clientX - org.x;
    const y = e.clientY - org.y;
    const now = performance.now();
    const dtSec = Math.max(8, now - ptr.t) / 1000;
    if (ptr.x > -900) {
      ptr.vx = ptr.vx * 0.45 + ((x - ptr.x) / dtSec) * 0.55;
      ptr.vy = ptr.vy * 0.45 + ((y - ptr.y) / dtSec) * 0.55;
    }
    ptr.x = x;
    ptr.y = y;
    ptr.t = now;
    ptr.isTouch = e.pointerType === 'touch';
  };

  const onTouchMove = (e: TouchEvent) => {
    if (!o.interactive || !o.touchBrush || paused || reducedMotion) return;
    const touch = e.touches[0];
    if (!touch) return;
    const org = getOrigin();
    const x = touch.clientX - org.x;
    const y = touch.clientY - org.y;
    const now = performance.now();
    const dtSec = Math.max(8, now - ptr.t) / 1000;
    if (ptr.x > -900) {
      ptr.vx = ptr.vx * 0.45 + ((x - ptr.x) / dtSec) * 0.55;
      ptr.vy = ptr.vy * 0.45 + ((y - ptr.y) / dtSec) * 0.55;
    }
    ptr.x = x;
    ptr.y = y;
    ptr.t = now;
    ptr.isTouch = true;
  };

  const onPointerLeave = () => {
    ptr.x = -9999;
    ptr.y = -9999;
    ptr.vx = 0;
    ptr.vy = 0;
  };

  const onVisibility = () => {
    if (!o.pauseWhenHidden) return;
    if (document.hidden) {
      cancelAnimationFrame(rafId);
    } else if (!paused && !destroyed && !reducedMotion) {
      startLoop();
    }
  };

  const onReducedMotionChange = () => {
    reducedMotion = Boolean(o.respectReducedMotion && reducedMotionQuery?.matches);
    if (reducedMotion) {
      cancelAnimationFrame(rafId);
      if (ctx) ctx.clearRect(0, 0, width, height);
    } else {
      fillFlakes();
      startLoop();
    }
  };

  const ro = new ResizeObserver(resize);
  ro.observe(o.root ?? document.documentElement);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  listenOn.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
  listenOn.addEventListener('touchmove', onTouchMove as EventListener, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
  reducedMotionQuery?.addEventListener?.('change', onReducedMotionChange);

  let mutTimer: ReturnType<typeof setTimeout> | null = null;
  const mo =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          if (mutTimer) return;
          mutTimer = setTimeout(() => {
            mutTimer = null;
            if (!destroyed) scanSurfaces();
          }, 420);
        })
      : null;
  if (mo && document.body) {
    mo.observe(o.root ?? document.body, { childList: true, subtree: true });
  }

  resize();
  scanSurfaces();
  fillFlakes();
  if (!reducedMotion) {
    startLoop();
  }

  const totalSnow = (pile: Pile) => {
    let sum = 0;
    for (let i = 0; i < pile.cols.length; i++) sum += pile.cols[i];
    return sum;
  };

  const api: FallingSnowController = {
    gust(strength = 1) {
      if (reducedMotion) return;
      const s = clamp(strength, 0.2, 2);
      gust += s * (Math.random() < 0.5 ? -1 : 1);
      const org = getOrigin();
      for (const el of targets) {
        const pile = piles.get(el);
        if (!pile) continue;
        const rect = el.getBoundingClientRect();
        const b = getBoxOf(el, rect);
        const top = rect.top + b.dy - org.y;
        if (top < 0 || top > height) continue;
        for (let i = 0; i < pile.cols.length; i += 4) {
          const take = pile.cols[i] * 0.42 * s;
          if (take > 1) {
            kickPowder(rect.left + b.dx - org.x + i * COL, top - pile.cols[i], gust * 110, 1);
          }
          for (let k = 0; k < 4 && i + k < pile.cols.length; k++) {
            pile.cols[i + k] *= 1 - 0.42 * s;
          }
        }
      }
    },
    burstAt(clientX: number, clientY: number, strength = 1) {
      if (reducedMotion || !o.interactive) return;
      const s = clamp(strength, 0.2, 2);
      const org = getOrigin();
      const x = clientX - org.x;
      const y = clientY - org.y;
      const dir = (Math.random() < 0.5 ? -1 : 1) * 45 * s;
      kickPowder(x, y, dir, Math.max(2, Math.round(6 * s)));
      // Gently disturb nearest settled surface around click point
      for (const el of targets) {
        const pile = piles.get(el);
        if (!pile) continue;
        const rect = el.getBoundingClientRect();
        const b = getBoxOf(el, rect);
        const left = rect.left + b.dx - org.x;
        const top = rect.top + b.dy - org.y;
        if (x < left - 18 || x > left + pile.w + 18 || Math.abs(y - top) > 36) continue;
        const ci = Math.round((x - left) / COL);
        for (let k = -5; k <= 5; k++) {
          const idx = ci + k;
          if (idx >= 0 && idx < pile.cols.length) {
            pile.cols[idx] *= Math.max(0.2, 1 - 0.45 * s * (1 - Math.abs(k) / 6));
          }
        }
      }
    },
    clear() {
      piles.clear();
      ground.cols.fill(0);
    },
    refreshSurfaces() {
      scanSurfaces();
    },
    setAmount(n: number) {
      o.amount = clamp(n, 0.2, 1.8);
      fillFlakes();
    },
    update(next: Partial<FallingSnowOptions>) {
      const colorChanged = next.color !== undefined && next.color !== o.color;
      Object.assign(o, next);
      if (next.maxFlakes !== undefined) o.maxFlakes = clamp(Math.round(next.maxFlakes), 0, 48);
      if (next.depth !== undefined) o.depth = clamp(next.depth, 0, 20);
      if (next.surfaceLimit !== undefined) o.surfaceLimit = clamp(Math.round(next.surfaceLimit), 0, 40);
      if (next.interactionRadius !== undefined) {
        o.interactionRadius = clamp(next.interactionRadius, 60, 180);
      }
      reducedMotion = Boolean(o.respectReducedMotion && reducedMotionQuery?.matches);
      if (colorChanged) sprites = buildSnowSprites(o.color, dark);
      if (
        next.size !== undefined ||
        next.style !== undefined ||
        next.depthVariation !== undefined
      ) {
        flakes = flakes.filter((f) => !f.isBurst).map((f) => createFlake(false, f.layer));
      }
      if (next.settle === false) api.clear();
      lastScan = -9;
      scanSurfaces();
      fillFlakes();
      if (reducedMotion) {
        cancelAnimationFrame(rafId);
        if (ctx) ctx.clearRect(0, 0, width, height);
      } else if (!paused) {
        startLoop();
      }
    },
    pause() {
      paused = true;
      cancelAnimationFrame(rafId);
    },
    resume() {
      if (destroyed || !paused) return;
      paused = false;
      if (!reducedMotion) startLoop();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (mutTimer) clearTimeout(mutTimer);
      mo?.disconnect();
      ro.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      listenOn.removeEventListener('pointermove', onPointerMove as EventListener);
      listenOn.removeEventListener('touchmove', onTouchMove as EventListener);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      reducedMotionQuery?.removeEventListener?.('change', onReducedMotionChange);
      canvas.remove();
    },
    getState(): FallingSnowState {
      let bg = 0;
      let mid = 0;
      let fg = 0;
      for (const f of flakes) {
        if (f.layer === 0) bg++;
        else if (f.layer === 1) mid++;
        else fg++;
      }
      let settledSum = totalSnow(ground);
      for (const p of piles.values()) settledSum += totalSnow(p);
      return {
        flakes: flakes.length,
        surfaces: piles.size,
        settled: Math.round(settledSum),
        paused,
        reducedMotion,
        layerCounts: { bg, mid, fg },
        avgFps: Math.round(avgFps),
      };
    },
  };

  return api;
}
