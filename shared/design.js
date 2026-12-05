"use strict";

// Stolen Valor design engine for the web previews: a canvas port of the plug-ins' shared
// PluginDesign library (Design.cpp, Controls.cpp, MenuStyle) and the interaction model of JUCE's
// sliders and buttons. Each demo describes its editor with these pieces. No audio is processed.

// ---------------------------------------------------------------------------------------------
// Colours: JUCE's Colour arithmetic, so blends and accents land on the plug-ins' exact values.

const Colour = {
  // 0xAARRGGBB.
  argb(value) {
    return { a: (value >>> 24) & 255, r: (value >>> 16) & 255, g: (value >>> 8) & 255, b: value & 255 };
  },
  hex(text) {
    const n = parseInt(text.replace("#", ""), 16);
    return { a: 255, r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  },
  css(c) {
    return `rgba(${c.r},${c.g},${c.b},${(c.a / 255).toFixed(4)})`;
  },
  toHex(c) {
    return [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, "0")).join("");
  },
  equal(a, b) {
    return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
  },
  withAlpha(c, alpha) {
    return { ...c, a: Math.max(0, Math.min(255, Math.round(alpha * 255))) };
  },
  withMultipliedAlpha(c, m) {
    return { ...c, a: Math.min(255, Math.round(m * c.a)) };
  },
  // Colour::interpolatedWith: a premultiplied tween by a whole 0-255 amount.
  interpolated(c1, c2, proportion) {
    if (proportion <= 0) return c1;
    if (proportion >= 1) return c2;
    const amount = Math.round(proportion * 255);
    const pre = (c) => [c.r * c.a / 255, c.g * c.a / 255, c.b * c.a / 255, c.a];
    const p = pre(c1), q = pre(c2);
    const t = p.map((v, i) => v + (q[i] - v) * amount / 256);
    const a = t[3];
    if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
    return { r: Math.round(t[0] * 255 / a), g: Math.round(t[1] * 255 / a), b: Math.round(t[2] * 255 / a), a: Math.round(a) };
  },
  brighter(c, amount) {
    const k = 1 / (1 + amount);
    return { r: Math.floor(255 - k * (255 - c.r)), g: Math.floor(255 - k * (255 - c.g)), b: Math.floor(255 - k * (255 - c.b)), a: c.a };
  },
  darker(c, amount) {
    const k = 1 / (1 + amount);
    return { r: Math.floor(k * c.r), g: Math.floor(k * c.g), b: Math.floor(k * c.b), a: c.a };
  },
  perceivedBrightness(c) {
    const f = (v) => (v / 255) ** 2;
    return Math.sqrt(0.241 * f(c.r) + 0.691 * f(c.g) + 0.068 * f(c.b));
  },
  // HSB brightness.
  brightness(c) {
    return Math.max(c.r, c.g, c.b) / 255;
  },
};

const sv = {
  linework: Colour.argb(0xff848484),
  white: Colour.argb(0xfff7f7f7),
  ink: Colour.argb(0xff101010),
  accent: Colour.argb(0xff54d2c8),
  buttonFace: Colour.argb(0xff29292b),
  black: Colour.argb(0xff000000),
  transparent: { r: 0, g: 0, b: 0, a: 0 },
  disabledOpacity: 0.5,
  faceInset: 6,
  tooltipDelayMs: 700,
  minus: "−",
};
sv.disabledIcon = sv.linework;

// A ColourGradient: stops as [position, colour], between two points.
class Gradient {
  constructor(c1, x1, y1, c2, x2, y2) {
    this.x1 = x1; this.y1 = y1; this.x2 = x2; this.y2 = y2;
    this.stops = [[0, c1], [1, c2]];
  }
  static vertical(c1, y1, c2, y2) {
    return new Gradient(c1, 0, y1, c2, 0, y2);
  }
  add(position, colour) {
    this.stops.push([position, colour]);
    this.stops.sort((a, b) => a[0] - b[0]);
    return this;
  }
  colourAt(t) {
    const s = this.stops;
    if (t <= s[0][0]) return s[0][1];
    for (let i = 1; i < s.length; i++)
      if (t <= s[i][0]) {
        const [p0, c0] = s[i - 1], [p1, c1] = s[i];
        return Colour.interpolated(c0, c1, (t - p0) / (p1 - p0));
      }
    return s[s.length - 1][1];
  }
  multiplyOpacity(m) {
    const g = new Gradient(sv.black, this.x1, this.y1, sv.black, this.x2, this.y2);
    g.stops = this.stops.map(([p, c]) => [p, { ...c, a: Math.round(c.a * m) }]);
    return g;
  }
  style(ctx) {
    const g = ctx.createLinearGradient(this.x1, this.y1, this.x2, this.y2);
    for (const [p, c] of this.stops) g.addColorStop(Math.max(0, Math.min(1, p)), Colour.css(c));
    return g;
  }
}

// ---------------------------------------------------------------------------------------------
// Geometry: JUCE's paths, so corners and strokes rasterise like the plug-in.

function roundedRect(path, x, y, w, h, cs) {
  const csx = Math.min(cs, w / 2), csy = Math.min(cs, h / 2);
  const kx = csx * 0.45, ky = csy * 0.45, x2 = x + w, y2 = y + h;
  path.moveTo(x + csx, y);
  path.lineTo(x2 - csx, y);
  path.bezierCurveTo(x2 - kx, y, x2, y + ky, x2, y + csy);
  path.lineTo(x2, y2 - csy);
  path.bezierCurveTo(x2, y2 - ky, x2 - kx, y2, x2 - csx, y2);
  path.lineTo(x + csx, y2);
  path.bezierCurveTo(x + kx, y2, x, y2 - ky, x, y2 - csy);
  path.lineTo(x, y + csy);
  path.bezierCurveTo(x, y + ky, x + kx, y, x + csx, y);
  path.closePath();
  return path;
}
const R = {
  reduced: (r, dx, dy = dx) => ({ x: r.x + dx, y: r.y + dy, w: r.w - 2 * dx, h: r.h - 2 * dy }),
  expanded: (r, dx, dy = dx) => ({ x: r.x - dx, y: r.y - dy, w: r.w + 2 * dx, h: r.h + 2 * dy }),
  translated: (r, dx, dy) => ({ ...r, x: r.x + dx, y: r.y + dy }),
  contains: (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h,
  centre: (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }),
  sizeKeepingCentre: (r, w, h) => ({ x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }),
  union: (a, b) => {
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
  },
};
const rect = (x, y, w, h) => ({ x, y, w, h });

function fillRounded(ctx, r, cs, style) {
  ctx.fillStyle = style;
  ctx.fill(roundedRect(new Path2D(), r.x, r.y, r.w, r.h, cs));
}
function strokeRounded(ctx, r, cs, width, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = "miter";
  ctx.stroke(roundedRect(new Path2D(), r.x, r.y, r.w, r.h, cs));
}
// RectanglePlacement::centred, getTransformToFit.
function fitTransform(source, target) {
  const s = Math.min(target.w / source.w, target.h / source.h);
  return new DOMMatrix([s, 0, 0, s, target.x + (target.w - source.w * s) / 2 - source.x * s,
                        target.y + (target.h - source.h * s) / 2 - source.y * s]);
}

// ---------------------------------------------------------------------------------------------
// Text: JUCE places a line of text by the font's ascent and descent, centring that box.

const fonts = { family: "Arial, 'Liberation Sans', Arimo, Helvetica, sans-serif" };
function font(size) {
  return `${size}px ${fonts.family}`;
}
// Arial's line box in JUCE: ascent .905 and descent .212 of the size.
function lineBox(size) {
  return { ascent: size * 0.905, descent: size * 0.212 };
}
// Graphics::drawText for one line. justification: "left" | "centred" | "right".
function drawText(ctx, text, r, size, colour, justification = "centred") {
  if (!text) return;
  ctx.font = font(size);
  ctx.fillStyle = Colour.css(colour);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const width = ctx.measureText(text.replace(/\s+$/, "")).width;
  const { ascent, descent } = lineBox(size);
  const y = r.y + (r.h - (ascent + descent)) / 2 + ascent;
  const x = justification === "left" ? r.x : justification === "right" ? r.x + r.w - width
    : r.x + (r.w - width) / 2;
  ctx.fillText(text, x, y);
}
function textWidth(ctx, text, size) {
  ctx.font = font(size);
  return ctx.measureText(text).width;
}

// ---------------------------------------------------------------------------------------------
// Shadow tiles: the exact Gaussian nine-slice masks from Design.cpp.

// Canvas filters arrived in Safari 18; older browsers blur in script.
const canvasBlur = (() => {
  try {
    const g = document.createElement("canvas").getContext("2d");
    g.filter = "blur(2px)";
    return g.filter === "blur(2px)";
  } catch { return false; }
})();
class ShadowTile {
  constructor(radius, sigma, ink = sv.black) {
    const resolution = 2;
    this.pad = Math.ceil(sigma * 3) + 2;
    this.corner = radius + this.pad;
    this.side = 2 * this.corner + 2;
    this.resolution = resolution;
    const n = Math.round(this.side * resolution);
    if (canvasBlur) {
      // The browser's Gaussian blur, on the GPU where there is one.
      const mask = document.createElement("canvas");
      mask.width = mask.height = n;
      const m = mask.getContext("2d");
      m.filter = "blur(" + sigma * resolution + "px)";
      m.scale(resolution, resolution);
      fillRounded(m, rect(this.pad, this.pad, this.side - 2 * this.pad, this.side - 2 * this.pad), radius, Colour.css(Colour.withAlpha(ink, 1)));
      this.mask = mask;
      return;
    }
    const shape = document.createElement("canvas");
    shape.width = shape.height = n;
    const g = shape.getContext("2d", { willReadFrequently: true });
    g.scale(resolution, resolution);
    fillRounded(g, rect(this.pad, this.pad, this.side - 2 * this.pad, this.side - 2 * this.pad), radius, "#fff");
    const src = g.getImageData(0, 0, n, n).data;
    const reach = Math.ceil(sigma * resolution * 3);
    const variance = Math.max(Number.MIN_VALUE, 2 * sigma * sigma * resolution * resolution);
    const kernel = new Float64Array(2 * reach + 1);
    let total = 0;
    for (let k = -reach; k <= reach; k++) total += kernel[k + reach] = Math.exp(-k * k / variance);
    for (let i = 0; i < kernel.length; i++) kernel[i] /= total;
    const alpha = new Float32Array(n * n), scratch = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) alpha[i] = src[i * 4 + 3];
    // Separable Gaussian, in the same order and precision as before, without per-tap bounds checks.
    for (let y = 0; y < n; y++) {
      const row = y * n;
      for (let x = 0; x < n; x++) {
        const from = Math.max(-reach, -x), to = Math.min(reach, n - 1 - x);
        let v = 0;
        for (let k = from; k <= to; k++) v += alpha[row + x + k] * kernel[k + reach];
        scratch[row + x] = v;
      }
    }
    const mask = document.createElement("canvas");
    mask.width = mask.height = n;
    const m = mask.getContext("2d");
    const out = m.createImageData(n, n);
    const data = out.data;
    for (let y = 0; y < n; y++) {
      const from = Math.max(-reach, -y), to = Math.min(reach, n - 1 - y);
      for (let x = 0; x < n; x++) {
        let v = 0;
        for (let k = from; k <= to; k++) v += scratch[(y + k) * n + x] * kernel[k + reach];
        const o = (y * n + x) * 4;
        data[o] = ink.r; data[o + 1] = ink.g; data[o + 2] = ink.b;
        data[o + 3] = Math.max(0, Math.min(255, Math.round(v)));
      }
    }
    m.putImageData(out, 0, 0);
    this.mask = mask;
  }
  draw(ctx, r, opacity, dy = 0) {
    const d = R.translated(R.expanded(r, this.pad), 0, dy);
    const c = this.corner, s = this.side, res = this.resolution;
    const wide = d.w > 2 * c, tall = d.h > 2 * c;
    const source = [0, c * res, (s - c) * res, s * res];
    const dx = [d.x, wide ? d.x + c : d.x + d.w / 2, wide ? d.x + d.w - c : d.x + d.w / 2, d.x + d.w];
    const dyv = [d.y, tall ? d.y + c : d.y + d.h / 2, tall ? d.y + d.h - c : d.y + d.h / 2, d.y + d.h];
    ctx.save();
    ctx.globalAlpha *= Math.round(opacity * 255) / 255;
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 3; x++) {
        if (x === 1 && y === 1) continue;
        const w = dx[x + 1] - dx[x], h = dyv[y + 1] - dyv[y];
        if (w <= 0 || h <= 0) continue;
        ctx.drawImage(this.mask, source[x], source[y], source[x + 1] - source[x], source[y + 1] - source[y],
                      dx[x], dyv[y], w, h);
      }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------------------------
// Enamel wordmark tiles: JUCE's Random, seeded as Design.cpp seeds it.

function enamelTile(base, direction) {
  const size = 64, cells = 16, pitch = size / cells;
  // JUCE's 48-bit generator, seed * 0x5deece66d + 11, in two 24-bit halves so every product is exact.
  const unit = 0x1000000, multiplierLow = 0xece66d, multiplierHigh = 0x5de;
  let high = 0, low = 0x5e94;
  const nextInt = () => {
    const bottom = low * multiplierLow + 11;
    const top = high * multiplierLow + low * multiplierHigh + Math.floor(bottom / unit);
    low = bottom % unit;
    high = top % unit;
    return (high * 256 + Math.floor(low / 0x10000)) | 0;
  };
  const nextFloat = () => Math.min((nextInt() >>> 0) / 4294967296, 1 - 1.1920929e-7);
  const nextIntMax = (max) => Math.floor((nextInt() >>> 0) * max / 4294967296);
  const mottling = Array.from({ length: cells * cells }, nextFloat);
  const noise = (x, y) => mottling[(y % cells) * cells + (x % cells)];
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  const g = tile.getContext("2d");
  const img = g.createImageData(size, size);
  const fround = Math.fround;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const col = Math.floor(x / pitch), row = Math.floor(y / pitch);
      const u = fround((x % pitch) / pitch), v = fround((y % pitch) / pitch);
      const top = fround(noise(col, row) + u * (noise(col + 1, row) - noise(col, row)));
      const bottom = fround(noise(col, row + 1) + u * (noise(col + 1, row + 1) - noise(col, row + 1)));
      const grain = Math.round(fround(8 * fround(top + v * (bottom - top)))) + nextIntMax(9);
      const shade = (base.r + direction * grain) & 255;
      const o = (y * size + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = shade;
      img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return tile;
}
let enamelTiles;
function drawEnamelWordmark(ctx, path, origin, dark) {
  enamelTiles ??= { ink: enamelTile(sv.ink, 1), white: enamelTile(sv.white, -1) };
  const pattern = ctx.createPattern(dark ? enamelTiles.white : enamelTiles.ink, "repeat");
  pattern.setTransform(new DOMMatrix([1, 0, 0, 1, origin[0], origin[1]]));
  ctx.fillStyle = pattern;
  ctx.fill(path);
}

// ---------------------------------------------------------------------------------------------
// Materials: Design.cpp's theme palettes and surfaces.

const panelRadius = 20, bevelWidth = 2, insertRadius = 24, frameWidth = 16;
let shadows;
function sharedShadows() {
  if (!shadows) {
    const edgeSigma = 1.3970201, contactSigma = edgeSigma * 1.5, tailSigma = edgeSigma * 4;
    shadows = {
      contactSigma,
      cardEdge: new ShadowTile(panelRadius, edgeSigma),
      cardContact: new ShadowTile(panelRadius, contactSigma),
      cardTail: new ShadowTile(panelRadius - contactSigma, tailSigma),
      button: new ShadowTile(8, 1.25, Colour.argb(0xff26211d)),
      smallDial: new ShadowTile(52, 2.5),
    };
  }
  return shadows;
}

class Materials {
  constructor(bounds) {
    this.enamelBounds = bounds;
    this.accent = sv.accent;
    this.theme(false);
  }
  theme(dark) {
    this.dark = dark;
    this.palette = dark
      ? { enamelTop: Colour.argb(0xff242424), enamelBottom: Colour.argb(0xff181818), text: sv.white,
          enamelQuarter: Colour.argb(0xff242424), idleIcon: sv.disabledIcon }
      : { enamelTop: Colour.argb(0xfff6f3f5), enamelBottom: Colour.argb(0xffe9e7e8), text: sv.ink,
          enamelQuarter: Colour.argb(0xfff3f0f1), idleIcon: Colour.argb(0xff626b67) };
    this.setAccent(this.accent);
    const b = this.enamelBounds;
    this.enamelGradient = Gradient.vertical(this.palette.enamelTop, b.y, this.palette.enamelBottom, b.y + b.h);
    if (!dark) this.enamelGradient.add(0.25, this.palette.enamelQuarter);
  }
  setAccent(colour) {
    this.accent = colour;
    this.palette.pointer = this.dark ? colour : Colour.interpolated(colour, sv.ink, 0.53);
  }
  accentText() {
    return Colour.perceivedBrightness(this.accent) > 0.5 ? sv.ink : sv.white;
  }
  enamel(ctx, r, radius) {
    fillRounded(ctx, r, radius, this.enamelGradient.style(ctx));
  }
  framedShell(ctx) {
    const insert = this.enamelBounds, radius = insertRadius;
    const outer = R.expanded(insert, frameWidth), top = outer.y, bottom = outer.y + outer.h;
    const metal = Gradient.vertical(Colour.argb(0xffe8e9eb), top, Colour.argb(0xffbabbbe), bottom)
      .add(0.48, Colour.argb(0xffb9b9bb));
    const frame = new Path2D();
    roundedRect(frame, outer.x, outer.y, outer.w, outer.h, insertRadius + frameWidth);
    const hole = R.reduced(insert, 1);
    roundedRect(frame, hole.x, hole.y, hole.w, hole.h, insertRadius - 1);
    ctx.fillStyle = metal.style(ctx);
    ctx.fill(frame, "evenodd");
    strokeRounded(ctx, R.reduced(outer, 0.5), radius + frameWidth - 0.5, 1,
                  Gradient.vertical(sv.white, top, Colour.argb(0xff565659), bottom).style(ctx));
    strokeRounded(ctx, R.expanded(insert, 2.5), radius + 2.5, 1,
                  Gradient.vertical(Colour.argb(0xffd5d5d7), insert.y, sv.white, insert.y + insert.h).style(ctx));
    strokeRounded(ctx, R.expanded(insert, 1), radius + 1, 2, Colour.css(Colour.argb(0xff353536)));
    this.enamel(ctx, insert, radius);
  }
  beveledFace(ctx, r, face) {
    const faceHeight = face.y2 - face.y1;
    const colourAt = (position, highlight) => {
      const y = r.y + position * r.h;
      const t = faceHeight > 0 ? Math.max(0, Math.min(1, (y - face.y1) / faceHeight)) : 0;
      return Colour.interpolated(face.colourAt(t), Colour.argb(0xffffffff), highlight);
    };
    const bevel = Gradient.vertical(colourAt(0, 0.84), r.y, colourAt(1, 0.48), r.y + r.h);
    const height = Math.max(30, r.h);
    for (const [p, h] of [[6 / height, 0.73], [12 / height, 0.52], [20 / height, 0.34], [1 - 8 / height, 0.18]])
      bevel.add(p, colourAt(p, h));
    fillRounded(ctx, r, panelRadius, bevel.style(ctx));
    fillRounded(ctx, R.reduced(r, bevelWidth), panelRadius - bevelWidth, face.style(ctx));
  }
  panelShadow(ctx, r) {
    const s = sharedShadows();
    s.cardTail.draw(ctx, R.reduced(r, s.contactSigma), 0.2, 7);
    s.cardContact.draw(ctx, r, 0.34, 3);
    s.cardEdge.draw(ctx, r, 0.38, 1.5);
  }
  card(ctx, r) {
    this.panelShadow(ctx, r);
    if (this.dark) this.panelFace(ctx, r);
    else this.beveledFace(ctx, r, this.enamelGradient);
  }
  panel(ctx, r) {
    this.panelShadow(ctx, r);
    this.panelFace(ctx, r);
  }
  panelFace(ctx, r) {
    const fill = Gradient.vertical(Colour.argb(0xff343538), r.y, Colour.argb(0xff18181a), r.y + r.h)
      .add(0.4, Colour.argb(0xff262628));
    this.beveledFace(ctx, r, fill);
  }
  insetPanel(ctx, r) {
    this.panelFace(ctx, r);
    const inside = Gradient.vertical(Colour.withAlpha(sv.ink, 0.58), r.y, sv.transparent, r.y + r.h)
      .add(0.22, Colour.withAlpha(sv.ink, 0.22)).add(0.65, Colour.withAlpha(sv.ink, 0.08));
    const shadowInset = bevelWidth + 0.5;
    strokeRounded(ctx, R.reduced(r, shadowInset), panelRadius - shadowInset, 1, inside.style(ctx));
    const soft = bevelWidth + 1;
    strokeRounded(ctx, R.reduced(r, soft), panelRadius - soft, 2, inside.multiplyOpacity(0.33).style(ctx));
  }
  button(ctx, r, active = false, hover = false, pressed = false) {
    sharedShadows().button.draw(ctx, r, 0.4, 2);
    const face = this.accent;
    fillRounded(ctx, r, 8, active
      ? Gradient.vertical(Colour.brighter(face, 0.08), r.y, Colour.darker(face, 0.1), r.y + r.h).style(ctx)
      : Colour.css(sv.buttonFace));
    fillRounded(ctx, R.reduced(r, 1), 7,
                Gradient.vertical(Colour.withAlpha(sv.white, 0.035), r.y + 1, Colour.withAlpha(sv.white, 0), r.y + 9).style(ctx));
    strokeRounded(ctx, R.reduced(r, 0.5), 7.5, 1,
                  Colour.css(active ? Colour.interpolated(face, sv.white, 0.28) : sv.linework));
    strokeRounded(ctx, R.reduced(r, 1.5), 6.5, 1,
                  Gradient.vertical(Colour.withAlpha(sv.white, 0.07), r.y, Colour.withAlpha(sv.white, 0), r.y + 7).style(ctx));
    if (hover || pressed) Materials.buttonFeedback(ctx, r, pressed);
  }
  static buttonFeedback(ctx, r, pressed) {
    fillRounded(ctx, R.reduced(r, 1), 7, Colour.css(Colour.withAlpha(sv.white, pressed ? 0.12 : 0.06)));
  }
}

// ---------------------------------------------------------------------------------------------
// Artwork: the shared dial images and icons.

const assetRoot = (() => {
  const script = document.currentScript?.src;
  return script ? new URL(".", script).href : new URL("../shared/", document.baseURI).href;
})();
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (location.protocol !== "file:") image.crossOrigin = "anonymous";
    image.onload = () => image.decode().then(() => resolve(image), () => resolve(image));
    image.onerror = () => reject(new Error(url));
    image.src = url;
  });
}
const artwork = {
  ready: Promise.all([loadImage(assetRoot + "assets/dial-silver.webp"), loadImage(assetRoot + "assets/dial-graphite.webp")])
    .then(([silver, graphite]) => Object.assign(artwork, { silver, graphite })),
};

// Icons in their SVG coordinates, with the content bounds JUCE fits into a box (drawWithin).
const icons = {
  sun: {
    bounds: rect(7.5, 7.5, 105, 105),
    draw(ctx) {
      ctx.fillStyle = "#F7F7F7";
      const p = new Path2D();
      p.arc(60, 60, 28.7, 0, Math.PI * 2);
      ctx.fill(p);
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.translate(60, 60); ctx.rotate(i * Math.PI / 4); ctx.translate(-60, -60);
        ctx.fill(new Path2D("M60 7.5 L53.3 24.8 L66.7 24.8 Z"));
        ctx.restore();
      }
    },
  },
  moon: {
    bounds: rect(12.610129356384277, 11.800000190734863, 94.53986358642578, 96.26213836669922),
    draw(ctx) {
      ctx.fillStyle = "#101010";
      ctx.fill(new Path2D("M 60.7 13 A 47.532892 47.532892 0 1 0 105.6 74.4 A 38.954594 38.954594 0 1 1 60.7 13 Z"));
      ctx.fill(new Path2D("M77.7 11.8 L82.3 25 L95.5 29.6 L82.3 34.2 L77.7 47.4 L73.1 34.2 L59.9 29.6 L73.1 25 Z"));
      ctx.fill(new Path2D("M97 47.5 L99.75 54.9 L107.15 57.65 L99.75 60.4 L97 67.8 L94.25 60.4 L86.85 57.65 L94.25 54.9 Z"));
    },
  },
  load: {
    bounds: rect(241.875, 301.0150451660156, 769.2750244140625, 718.80517578125),
    draw(ctx) {
      ctx.fillStyle = "#F7F7F7";
      ctx.save();
      ctx.translate(627, 661); ctx.scale(0.975, 1.165); ctx.translate(-627, -655);
      ctx.fill(new Path2D("M305 346 H499 Q520 346 535 364 L606 443 Q616 455 626 455 H970 Q1021 455 1021 505 V898 Q1021 963 956 963 H297 Q232 963 232 898 V422 Q232 346 305 346 Z M352 585 H902 Q933 585 933 616 V842 Q933 873 902 873 H352 Q321 873 321 842 V616 Q321 585 352 585 Z"), "evenodd");
      ctx.restore();
    },
  },
  save: {
    bounds: rect(23, 29, 74, 69),
    draw(ctx) {
      ctx.fillStyle = "#F7F7F7";
      ctx.fill(new Path2D("M29 29 H43 V47 Q43 52 48 52 H71 Q76 52 76 47 V29 H82 L97 44 V92 Q97 98 91 98 H29 Q23 98 23 92 V35 Q23 29 29 29 Z M37 64 H83 Q86 64 86 67 V86 Q86 89 83 89 H37 Q34 89 34 86 V67 Q34 64 37 64 Z"), "evenodd");
      ctx.fill(roundedRect(new Path2D(), 67, 33, 6, 15, 1.5));
    },
  },
  previous: {
    bounds: rect(728, 61.5, 10.00006103515625, 4.999992370605469),
    draw(ctx) {
      ctx.fillStyle = "#f7f7f7";
      ctx.fill(new Path2D("M727.99999,66.49999 L738.00005,66.49999 L733.00007,61.5 Z"), "evenodd");
    },
  },
  next: {
    bounds: rect(728, 77.5000228881836, 10.00006103515625, 4.999977111816406),
    draw(ctx) {
      ctx.fillStyle = "#f7f7f7";
      ctx.fill(new Path2D("M727.99999,77.50002 L738.00005,77.50002 L733.00007,82.5 Z"), "evenodd");
    },
  },
};
// Drawable::drawWithin(box, RectanglePlacement::centred).
function drawIcon(ctx, icon, box, ...args) {
  ctx.save();
  ctx.transform(...matrixArgs(fitTransform(icon.bounds, box)));
  icon.draw(ctx, ...args);
  ctx.restore();
}
const matrixArgs = (m) => [m.a, m.b, m.c, m.d, m.e, m.f];

// ---------------------------------------------------------------------------------------------
// Dials: Dial::paint and Style::drawRotarySlider.

const rotaryStart = Math.PI * 1.25, rotaryEnd = Math.PI * 2.75;
// A dial face: its layout in the component, tick and pointer outlines, and its shadow.
class DialFace {
  // As Design.cpp: minor ticks use linework; major ticks use majorTickColour, or the palette text.
  constructor({ slider, textBox, tickSize, ticks, majorTicks, majorTickColour, pointer, shadowRadius }) {
    this.slider = slider; this.textBox = textBox; this.tickSize = tickSize;
    this.ticks = new Path2D(ticks);
    this.majorTicks = majorTicks ? new Path2D(majorTicks) : null;
    this.majorTickColour = majorTickColour;
    this.pointerData = pointer;
    this.pointer = new Path2D(pointer);
    this.pointerBox = pathBounds(pointer);
    this.shadowRadius = shadowRadius;
  }
  get shadow() {
    return (this._shadow ??= new ShadowTile(this.shadowRadius, 2.5));
  }
}
// Bounds of an SVG path made of absolute M/L/Q/C/Z commands (control points included, as JUCE's).
function pathBounds(d) {
  const n = d.match(/-?\d*\.?\d+(?:e-?\d+)?/g).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]);
    y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]);
  }
  return rect(x0, y0, x1 - x0, y1 - y0);
}
function transformedBounds(r, m) {
  const pts = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]
    .map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return rect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}
function drawDialFace(ctx, materials, face, origin) {
  const b = R.translated(face.slider, origin.x, origin.y);
  const c = R.centre(b), half = face.tickSize / 2;
  ctx.save();
  ctx.translate(c.x - half, c.y - half);
  ctx.fillStyle = Colour.css(sv.linework);
  ctx.fill(face.ticks);
  if (face.majorTicks) {
    ctx.fillStyle = Colour.css(face.majorTickColour ?? materials.palette.text);
    ctx.fill(face.majorTicks);
  }
  ctx.restore();
  face.shadow.draw(ctx, b, 0.5, 3);
  const image = materials.dark ? artwork.graphite : artwork.silver;
  if (image) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, b.x, b.y, b.w, b.h);
  }
}
function drawPointer(ctx, materials, face, origin, proportion) {
  const s = face.slider;
  const angle = rotaryStart + proportion * (rotaryEnd - rotaryStart);
  const m = new DOMMatrix().translate(origin.x + s.x, origin.y + s.y)
    .translate(s.w / 2, s.h / 2).rotate(angle * 180 / Math.PI).translate(-s.w / 2, -s.h / 2);
  ctx.save();
  ctx.setTransform(ctx.getTransform().multiply(m));
  ctx.fillStyle = Colour.css(materials.palette.pointer);
  ctx.fill(face.pointer);
  ctx.restore();
  const box = transformedBounds(face.pointerBox, m);
  const light = Gradient.vertical(Colour.withAlpha(sv.ink, 0.22), box.y, Colour.withAlpha(sv.white, 0.22), box.y + box.h)
    .add(0.5, sv.transparent);
  ctx.save();
  ctx.setTransform(ctx.getTransform().multiply(m));
  // The gradient is in panel space; draw it through the inverse so it stays vertical.
  const inv = m.inverse();
  const g = ctx.createLinearGradient(...applyPoint(inv, 0, box.y), ...applyPoint(inv, 0, box.y + box.h));
  for (const [p, col] of light.stops) g.addColorStop(p, Colour.css(col));
  ctx.fillStyle = g;
  ctx.fill(face.pointer);
  ctx.restore();
}
function applyPoint(m, x, y) {
  return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
}

// Draws into a temporary layer, then composites it at an opacity (Graphics::beginTransparencyLayer).
// Scratch canvases for transparency layers, reused between frames (layers can nest).
const layerPool = [];
let layerDepth = 0;
function withLayer(ctx, opacity, bounds, paint) {
  if (opacity >= 1) { paint(ctx); return; }
  const t = ctx.getTransform();
  const scale = Math.hypot(t.a, t.b);
  const pad = 12;
  const b = R.expanded(bounds, pad);
  const layer = (layerPool[layerDepth] ??= document.createElement("canvas"));
  const w = Math.ceil(b.w * scale), h = Math.ceil(b.h * scale);
  if (layer.width < w || layer.height < h) {
    layer.width = Math.max(layer.width, w);
    layer.height = Math.max(layer.height, h);
  }
  const lc = layer.getContext("2d");
  lc.setTransform(1, 0, 0, 1, 0, 0);
  lc.clearRect(0, 0, w, h);
  lc.setTransform(scale, 0, 0, scale, -b.x * scale, -b.y * scale);
  layerDepth++;
  try { paint(lc); } finally { layerDepth--; }
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.drawImage(layer, 0, 0, w, h, b.x, b.y, w / scale, h / scale);
  ctx.restore();
}

// An Action button (Controls.cpp): face inset by 6 from its bounds.
function drawAction(ctx, materials, a) {
  const face = R.reduced(a.bounds, sv.faceInset);
  const enabled = a.enabled !== false;
  const raised = a.raised !== false, feedback = a.feedback !== false;
  const active = raised && a.selectedFace !== false && !!a.on;
  const over = enabled && feedback && !!a.hover, down = enabled && feedback && !!a.down;
  const paint = (g) => {
    if (raised) materials.button(g, face, active, over, down);
    else if (over || down) Materials.buttonFeedback(g, face, down);
    if (a.content) a.content(g, face, !!a.on);
    else drawText(g, a.text, face, 17, active ? materials.accentText() : sv.white);
  };
  withLayer(ctx, enabled ? 1 : sv.disabledOpacity, a.bounds, paint);
}

// ---------------------------------------------------------------------------------------------
// Parameter ranges: JUCE NormalisableRange, with skew or custom mapping.

class Range {
  constructor(start, end, interval = 0, skew = 1, toValue, toProportion) {
    Object.assign(this, { start, end, interval, skew, custom: toValue && { toValue, toProportion } });
  }
  proportion(v) {
    if (this.custom) return Math.max(0, Math.min(1, this.custom.toProportion(this.start, this.end, v)));
    const p = Math.max(0, Math.min(1, (v - this.start) / (this.end - this.start)));
    return this.skew === 1 ? p : p ** this.skew;
  }
  value(p) {
    p = Math.max(0, Math.min(1, p));
    let v = this.custom ? this.custom.toValue(this.start, this.end, p)
      : this.start + (this.end - this.start) * (this.skew === 1 ? p : p ** (1 / this.skew));
    if (this.interval > 0) v = this.start + this.interval * Math.round((v - this.start) / this.interval);
    return Math.max(this.start, Math.min(this.end, v));
  }
}

// ---------------------------------------------------------------------------------------------
// Value text: ValueText.h.

const valueText = {
  fixed(v, places) {
    const s = 10 ** places;
    return (Math.sign(v) * Math.round(Math.abs(v) * s) / s).toFixed(places);
  },
  signed(v, places) {
    const magnitude = valueText.fixed(Math.abs(v), places);
    return (v < 0 && Number(magnitude) !== 0 ? sv.minus : "") + magnitude;
  },
  decibels(db) {
    if (db === -Infinity) return sv.minus + "inf dB";
    return valueText.signed(db, 1) + " dB";
  },
  milliseconds(ms) {
    if (Math.round(ms * 10) < 10000) return valueText.fixed(ms, 1) + " ms";
    return (Math.round(ms / 10) / 100).toFixed(2) + " s";
  },
  number(text) {
    const t = String(text).trim().replace(/−/g, "-");
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return undefined;
    const v = Number(t);
    return Number.isFinite(v) ? v : undefined;
  },
  parseMilliseconds(text) {
    let t = String(text).trim(), m = 1;
    if (/ms$/i.test(t)) t = t.slice(0, -2);
    else if (/s$/i.test(t)) { t = t.slice(0, -1); m = 1000; }
    const n = valueText.number(t);
    return n === undefined ? undefined : n * m;
  },
  parseDecibels(text) {
    let t = String(text).trim();
    if (/db$/i.test(t)) t = t.slice(0, -2);
    return valueText.number(t);
  },
};

// TimingDivisions.h.
const timing = (() => {
  const grid = [
    [["1/64", 1 / 16], ["1/32", 1 / 8], ["1/16", 1 / 4], ["1/8", 1 / 2], ["1/4", 1], ["1/2", 2], ["1/1", 4]],
    [["1/64T", 1 / 24], ["1/32T", 1 / 12], ["1/16T", 1 / 6], ["1/8T", 1 / 3], ["1/4T", 2 / 3], ["1/2T", 4 / 3], ["1/1T", 8 / 3]],
    [["3/128", 3 / 32], ["3/64", 3 / 16], ["3/32", 3 / 8], ["3/16", 3 / 4], ["3/8", 1.5], ["3/4", 3], ["3/2", 6]],
  ];
  const all = grid.flat().map(([label, beats]) => ({ label, beats }));
  const byDuration = [...all].sort((a, b) => a.beats - b.beats);
  function find(text) {
    let label = String(text).trim();
    const dot = label.endsWith(".");
    if (dot) label = label.slice(0, -1);
    for (let feel = 0; feel < 3; feel++)
      for (let slot = 0; slot < 7; slot++)
        if (grid[feel][slot][0].toLowerCase() === label.toLowerCase()) {
          if (!dot) return { slot, feel };
          return feel === 0 ? { slot, feel: 2 } : undefined;
        }
    return undefined;
  }
  const durationIndex = (slot, feel) => byDuration.findIndex((d) => d.beats === grid[feel][slot][1]);
  return { grid: grid.map((row) => row.map(([label, beats]) => ({ label, beats }))), byDuration, find, durationIndex };
})();

// ---------------------------------------------------------------------------------------------
// The editor host: canvas sizing, background caching, hotspots, menus, tooltips and text entry.

class Editor {
  // width, height: the plug-in's logical surface. Three stacked canvases, each drawn in those units:
  // paintStatic (redrawn when the theme, accent or size changes), paintDynamic (redrawn on repaint())
  // and paintLive (redrawn every frame while an animation runs and the editor is on screen, inside
  // liveBounds when given). The browser composites the stack, so a frame only touches what changed.
  constructor({ root, width, height, materials, paintStatic, paintDynamic, paintLive, liveBounds }) {
    Object.assign(this, { root, width, height, materials, paintStatic, paintDynamic, paintLive, liveBounds });
    this.canvas = root.querySelector("canvas");
    this.layers = [this.canvas];
    for (let i = 0; i < 2; i++) {
      const layer = document.createElement("canvas");
      layer.setAttribute("aria-hidden", "true");
      layer.hidden = true;
      this.layers[this.layers.length - 1].after(layer);
      this.layers.push(layer);
    }
    this.contexts = this.layers.map((c) => c.getContext("2d"));
    this.controls = root.querySelector(".controls");
    this.backgroundKey = "";
    this.layerDirty = true;
    this.pending = false;
    this.animations = new Set();
    this.visible = true;
    new ResizeObserver(() => this.layout()).observe(root);
    new IntersectionObserver((entries) => {
      this.visible = entries.some((e) => e.isIntersecting);
      if (this.visible) this.frame();
    }).observe(root);
    document.addEventListener("visibilitychange", () => this.frame());
    this.layout();
  }
  get scale() {
    return this.root.clientWidth / this.width;
  }
  layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(this.root.clientWidth * dpr));
    const h = Math.max(1, Math.round(w * this.height / this.width));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      for (const layer of this.layers) { layer.width = w; layer.height = h; }
      this.backgroundKey = "";
      this.layerDirty = true;
      this.resized?.();
    }
    this.root.style.setProperty("--scale", String(this.scale));
    this.frame();
  }
  invalidateBackground() {
    this.backgroundKey = "";
    this.repaint();
  }
  // The controls changed: redraw them on the next frame.
  repaint() {
    this.layerDirty = true;
    this.frame();
  }
  // Schedules a frame. Animations keep requesting frames while the editor is visible.
  frame() {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame((time) => {
      this.pending = false;
      this.paint(time);
      if (this.animations.size && this.visible && !document.hidden) this.frame();
    });
  }
  paint(time) {
    // Nothing is shown until the dial artwork has arrived, so the first frame is complete.
    if (!artwork.silver) return;
    const [background, dynamic, live] = this.contexts;
    const { width: cw, height: ch } = this.canvas;
    const s = cw / this.width;
    const key = cw + "x" + ch + ":" + this.staticKey();
    if (key !== this.backgroundKey) {
      // Outside the metal frame stays transparent: the page shows through, not the plug-in's window.
      background.setTransform(1, 0, 0, 1, 0, 0);
      background.clearRect(0, 0, cw, ch);
      background.setTransform(s, 0, 0, s, 0, 0);
      this.paintStatic(background);
      this.backgroundKey = key;
      this.layerDirty = true;
    }
    const full = this.layerDirty || !this.liveBounds;
    if (this.layerDirty) {
      dynamic.setTransform(1, 0, 0, 1, 0, 0);
      dynamic.clearRect(0, 0, cw, ch);
      dynamic.setTransform(s, 0, 0, s, 0, 0);
      this.paintDynamic(dynamic, time);
      this.layerDirty = false;
    }
    if (this.paintLive) {
      live.setTransform(1, 0, 0, 1, 0, 0);
      live.save();
      if (full) live.clearRect(0, 0, cw, ch);
      else {
        // Only the animated area changes between frames: clear and draw it on whole device pixels.
        const r = this.liveBounds;
        const x = Math.floor(r.x * s), y = Math.floor(r.y * s);
        const w = Math.ceil((r.x + r.w) * s) - x, h = Math.ceil((r.y + r.h) * s) - y;
        live.clearRect(x, y, w, h);
        live.beginPath(); live.rect(x, y, w, h); live.clip();
      }
      live.setTransform(s, 0, 0, s, 0, 0);
      this.paintLive(live, time);
      live.restore();
    }
    if (!this.shown) {
      this.shown = true;
      for (const layer of this.layers) layer.hidden = false;
      this.root.dispatchEvent(new CustomEvent("sv-rendered", { bubbles: true }));
    }
  }
  // The three layers flattened into one canvas, for tests and screenshots.
  // window: fill behind with the plug-in window's ink, as the plug-in's own snapshots show it.
  snapshot(window = false) {
    const out = document.createElement("canvas");
    out.width = this.canvas.width; out.height = this.canvas.height;
    const g = out.getContext("2d");
    if (window) { g.fillStyle = Colour.css(sv.ink); g.fillRect(0, 0, out.width, out.height); }
    for (const layer of this.layers) g.drawImage(layer, 0, 0);
    return out;
  }
  staticKey() {
    return "";
  }

  // A hotspot: an accessible element over a control's bounds (logical units).
  hotspot(bounds, { id, label, tooltip, role = "button", shape = "rect" }) {
    const el = document.createElement(role === "slider" ? "div" : "button");
    if (role === "button") el.type = "button";
    else el.setAttribute("role", role);
    el.className = "hotspot" + (shape === "round" ? " round" : "");
    el.id = id;
    el.tabIndex = 0;
    if (label) el.setAttribute("aria-label", label);
    if (tooltip) el.dataset.tip = tooltip;
    this.place(el, bounds);
    this.controls.append(el);
    tooltips.attach(el);
    return el;
  }
  place(el, b) {
    el.style.left = (b.x / this.width * 100) + "%";
    el.style.top = (b.y / this.height * 100) + "%";
    el.style.width = (b.w / this.width * 100) + "%";
    el.style.height = (b.h / this.height * 100) + "%";
  }
  // A client point in logical units.
  local(event) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - r.left) / r.width * this.width, y: (event.clientY - r.top) / r.height * this.height };
  }
  // A logical rectangle in client coordinates.
  client(b) {
    const r = this.canvas.getBoundingClientRect();
    const k = r.width / this.width;
    return { left: r.left + b.x * k, top: r.top + b.y * k, width: b.w * k, height: b.h * k, scale: k };
  }
}

// Momentary button feedback: hover and press states for an Action.
function bindPress(el, action, editor) {
  el.addEventListener("pointerenter", () => { action.hover = true; editor.repaint(); });
  el.addEventListener("pointerleave", () => { action.hover = false; action.down = false; editor.repaint(); });
  el.addEventListener("pointerdown", (e) => { if (e.button === 0) { action.down = true; editor.repaint(); } });
  window.addEventListener("pointerup", () => { if (action.down) { action.down = false; editor.repaint(); } });
}

// JUCE's RotaryHorizontalVerticalDrag: 250 screen pixels of right or upward movement cover the range.
// Double-click returns to the default; the wheel nudges; arrow keys step.
function bindDial(el, editor, dial) {
  let drag;
  const sensitivity = 250;
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !dial.enabled()) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, start: dial.proportion(), moved: false };
    dial.dragStart?.();
  });
  el.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const delta = (dial.vertical ? 0 : dx) - dy;
    if (!drag.moved && Math.abs(delta) < 1) return;
    drag.moved = true;
    dial.setProportion(Math.max(0, Math.min(1, drag.start + delta / sensitivity)));
  });
  const end = () => {
    if (!drag) return;
    drag = undefined;
    dial.dragEnd?.();
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener("wheel", (e) => {
    if (!dial.enabled()) return;
    e.preventDefault();
    const step = (e.deltaY > 0 ? -1 : 1) * (e.shiftKey ? 0.01 : 0.05);
    dial.setProportion(Math.max(0, Math.min(1, dial.proportion() + step)));
  }, { passive: false });
  el.addEventListener("keydown", (e) => {
    if (!dial.enabled()) return;
    const steps = { ArrowUp: 0.01, ArrowRight: 0.01, ArrowDown: -0.01, ArrowLeft: -0.01, PageUp: 0.1, PageDown: -0.1 };
    if (e.key in steps) {
      e.preventDefault();
      dial.setProportion(Math.max(0, Math.min(1, dial.proportion() + steps[e.key])));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      dial.setProportion(e.key === "Home" ? 0 : 1);
    } else if (e.key === "Enter" && dial.edit) {
      e.preventDefault();
      dial.edit();
    }
  });
}

// A text editor over a readout, like JUCE's Label editor: ink face, white Arial, accent outline.
function editText(editor, box, value, commit) {
  closeMenu();
  const input = document.createElement("input");
  input.className = "sv-edit";
  input.value = value;
  input.spellcheck = false;
  input.autocomplete = "off";
  const c = editor.client(box);
  // On a small screen the editor grows around the readout so the text stays legible.
  const size = Math.max(14, 17 * c.scale);
  const width = Math.max(c.width, size * 6), height = Math.max(c.height, size * 1.5);
  Object.assign(input.style, {
    left: Math.max(4, Math.min(innerWidth - width - 4, c.left + (c.width - width) / 2)) + "px",
    top: Math.max(4, Math.min(innerHeight - height - 4, c.top + (c.height - height) / 2)) + "px",
    width: width + "px", height: height + "px",
    fontSize: size + "px", outlineColor: Colour.css(editor.materials.accent),
  });
  document.body.append(input);
  input.focus();
  input.select();
  let done = false;
  const finish = (apply) => {
    if (done) return;
    done = true;
    input.remove();
    if (apply) commit(input.value);
    editor.repaint();
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); finish(true); }
    else if (e.key === "Escape") { e.preventDefault(); finish(false); }
  });
  input.addEventListener("blur", () => finish(true));
  const cancel = () => finish(true);
  window.addEventListener("resize", cancel, { once: true });
}

// ---------------------------------------------------------------------------------------------
// Menus: MenuStyle's rows, in the editor's scale.

let openMenuState;
function closeMenu(restoreFocus = false) {
  if (!openMenuState) return;
  const { element, anchor, onClose } = openMenuState;
  openMenuState = undefined;
  element.remove();
  onClose?.();
  if (restoreFocus) anchor?.focus({ preventScroll: true });
}
// items: { label, action, ticked, custom } | { header } | { field: { value, apply } }.
// target: logical rectangle the menu opens against; align "left" or "centre"; minWidth in logical units.
function showMenu(editor, anchor, target, items, { minWidth = 0, align = "left", textPadding = 24, onClose } = {}) {
  closeMenu();
  // Menus follow the instrument's size, like the plug-in's, but never shrink below legible text.
  const scale = Math.max(editor.client(target).scale, 12 / 17);
  const menu = document.createElement("div");
  menu.className = "sv-menu";
  menu.setAttribute("role", "menu");
  menu.style.setProperty("--menu-scale", String(scale));
  const rows = [];
  for (const item of items) {
    if (item.field) {
      const row = document.createElement("div");
      row.className = "sv-menu-row sv-menu-field";
      const input = document.createElement("input");
      input.value = item.field.value;
      input.spellcheck = false;
      input.autocomplete = "off";
      input.setAttribute("aria-label", item.label || "Value");
      input.addEventListener("input", () => input.classList.remove("invalid"));
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (item.field.apply(input.value)) closeMenu(true);
          else input.classList.add("invalid");
        } else if (e.key === "Escape") {
          e.preventDefault();
          closeMenu(true);
        }
      });
      input.addEventListener("focus", () => input.select());
      row.append(input);
      menu.append(row);
      rows.push(input);
      continue;
    }
    const row = document.createElement("button");
    row.type = "button";
    row.className = "sv-menu-row" + (item.compact ? " compact" : "");
    row.setAttribute("role", "menuitem");
    row.textContent = item.label;
    row.style.setProperty("--pad", (item.compact ? 4 : textPadding) + "px");
    row.addEventListener("click", () => { closeMenu(true); item.action(); });
    menu.append(row);
    rows.push(row);
  }
  document.body.append(menu);
  // Width: the widest row's text plus its padding, or the target's width.
  const probe = document.createElement("canvas").getContext("2d");
  let width = minWidth;
  for (const item of items) {
    if (item.field) width = Math.max(width, 136 + 4);
    else width = Math.max(width, textWidth(probe, item.label, 17) + (item.compact ? 8 + 4 : 2 * Math.max(textPadding, 30)));
  }
  menu.style.width = (width * scale) + "px";
  const t = editor.client(target);
  const h = menu.offsetHeight;
  let left = align === "centre" ? t.left + (t.width - width * scale) / 2 : t.left;
  left = Math.max(4, Math.min(innerWidth - width * scale - 4, left));
  let top = t.top + t.height;
  if (top + h > innerHeight - 4 && t.top - h > 4) top = t.top - h;
  menu.style.left = left + "px";
  menu.style.top = Math.max(4, top) + "px";
  openMenuState = { element: menu, anchor, onClose };
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); closeMenu(true); return; }
    if (e.target.tagName === "INPUT" || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const i = rows.indexOf(document.activeElement);
    rows[(i + rows.length + (e.key === "ArrowDown" ? 1 : -1)) % rows.length]?.focus();
  });
  rows[0]?.focus({ preventScroll: true });
  return menu;
}
document.addEventListener("pointerdown", (e) => {
  if (openMenuState && !openMenuState.element.contains(e.target) && !openMenuState.anchor?.contains(e.target)) closeMenu();
}, true);
window.addEventListener("resize", () => closeMenu());
window.addEventListener("blur", () => closeMenu());
document.addEventListener("scroll", (e) => {
  if (openMenuState && !openMenuState.element.contains(e.target)) closeMenu();
}, { capture: true, passive: true });

// ---------------------------------------------------------------------------------------------
// Tooltips: Style::drawTooltip, after the family's delay.

const tooltips = (() => {
  let tip, timer, anchor;
  const element = () => {
    if (!tip) {
      tip = document.createElement("div");
      tip.className = "sv-tooltip";
      tip.setAttribute("role", "tooltip");
      tip.hidden = true;
      document.body.append(tip);
    }
    return tip;
  };
  const hide = () => {
    clearTimeout(timer);
    anchor = undefined;
    if (tip) tip.hidden = true;
  };
  const show = (el, x, y) => {
    const t = element();
    t.textContent = el.dataset.tip;
    // Sized with the instrument, as the plug-in's tooltip is with its window, but kept readable.
    const scale = Number(getComputedStyle(el.closest(".instrument") ?? document.body).getPropertyValue("--scale")) || 1;
    t.style.fontSize = Math.max(12, 17 * scale) + "px";
    t.hidden = false;
    const left = Math.max(4, Math.min(innerWidth - t.offsetWidth - 4, x + 12));
    const top = y + 18 + t.offsetHeight > innerHeight - 4 ? y - t.offsetHeight - 6 : y + 18;
    t.style.left = left + "px";
    t.style.top = Math.max(4, top) + "px";
  };
  return {
    attach(el) {
      el.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || e.buttons || openMenuState || !el.dataset.tip) return;
        if (anchor === el && tip && !tip.hidden) return;
        clearTimeout(timer);
        anchor = el;
        timer = setTimeout(() => show(el, e.clientX, e.clientY), sv.tooltipDelayMs);
      });
      el.addEventListener("pointerleave", hide);
      el.addEventListener("pointerdown", hide);
      el.addEventListener("focus", () => {
        if (!el.matches(":focus-visible") || !el.dataset.tip) return;
        const r = el.getBoundingClientRect();
        anchor = el;
        timer = setTimeout(() => show(el, r.left, r.bottom - 12), sv.tooltipDelayMs);
      });
      el.addEventListener("blur", hide);
    },
    hide,
  };
})();
window.addEventListener("blur", () => tooltips.hide());
document.addEventListener("scroll", () => tooltips.hide(), { capture: true, passive: true });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") tooltips.hide(); });

// ---------------------------------------------------------------------------------------------
// Appearance: AppearanceButton's menu. The demo keeps its choice for the visit only.

function parseHex(text) {
  let t = String(text).trim();
  if (t.startsWith("#")) t = t.slice(1);
  return /^[0-9a-f]{6}$/i.test(t) ? Colour.hex(t) : undefined;
}
function appearanceMenu(editor, anchor, faceBounds, apply) {
  const m = editor.materials;
  const items = [
    { label: m.dark ? "Light Theme" : "Dark Theme", action: () => apply(!m.dark, m.accent) },
    { label: "Accent color", field: { value: "#" + Colour.toHex(m.accent), apply: (v) => {
      const c = parseHex(v);
      if (!c) return false;
      apply(m.dark, c);
      return true;
    } } },
    { label: "Reset", action: () => apply(false, sv.accent) },
  ];
  const probe = document.createElement("canvas").getContext("2d");
  const ideal = (s) => textWidth(probe, s, 17) + 2 * 30;
  const width = Math.max(ideal(items[0].label), ideal("Reset"), 136) + 4;
  showMenu(editor, anchor, R.sizeKeepingCentre(faceBounds, width, faceBounds.h), items,
           { minWidth: width, align: "left" });
}
