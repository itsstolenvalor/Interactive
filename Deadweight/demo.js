"use strict";

// Deadweight browser preview. Native WebP artwork and Canvas dial indents;
// graphs and changing control states are drawn over it. No audio is processed.
// Shared helpers live in ../shared/preview.js.
const canvas = $("panel");
const context = canvas.getContext("2d", { alpha: false });
const instrument = $("instrument");
const controls = $("controls");
const W = 1141, H = 446;
context.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
// The dial-plate sheets are under 1.5 KB each, so they ship inline instead of as two requests.
// Layer entries: [sheet x, sheet y, width, height, panel x, panel y].
const layerData = {"light":{"holdPlate":[0,0,15,34,131.5,308],"releasePlate":[15,0,26,32,353.5,312.5]},"dark":{"holdPlate":[0,0,16,34,131,308],"releasePlate":[16,0,26,33,353.5,312]}};
const layerSheets = {
  light: "data:image/webp;base64,UklGRswDAABXRUJQVlA4TL8DAAAvKEAIEAfDoJEkKX1owL88VMAWnwgGbSM5yn0h8PwJPoW2ZtC2jaDsMDx/ek9imuf/DQ7H/TeMAzBzzm/NnOtZAABWGiARiWjFAABKkYBIlABKAPEvJCJRWimSJBGttCKSP9AKJDVCshrTaaUVkyUtCHzFpFD+3Zlzfmu/Ptv51DBQtLY9bpywQ2whYYwTDwkhadIEY8TiIRqiEM1StWabtfve3v9dSGK7g++L6L8Dt5EUqRqqp2np7hMHt974q0dPnj1/9vThVf/jOQBP0pF2PSnU7PzZXwcfvc9333n54vnjh9eXvLjEzcMnz3t4nvd0Fobg+svPPp9fPOs+/fD997JP2j+ubhLxg0z2iBEsnOk0V1/V02Z7dP1g8fEHoryt/7i8wfWF06vlrEeSg2FAu1xM540+2r6+f+eL80vN7Xk4eIvrhzcJLADoTnftao5vOtO++eHPy/7cWYdz9N4xqQK0MNE1ul0vF8u2+XY9L1p71wFnvmcSAXTWwSLm2DVcL1e3b31dV3nme3e2O/W81/vz/hx0ZNLElkSg2XxaDyuOcut3DhvveuLvGx3SGARWk4Mhq2FZj/zd40DeRgbOHQFETkw3s+loWAWQ1llnsE+IQGrUbMlGYzGri6oYlqOK1sMdvzrZ/967SA7WMDmTZDOdlEDFohqVIY60u9eHkHQWSOKuCS7kSgCoqyI4A/zi7G9pizOWHeNOTS7HdVGqqhyigrK7rf2Z3PSeIGGDmSQXeVKQJVTFgpWxxBGOzd+WWsNgYMwtpqMEAEhp3aE1m91pyrRIDARXk3GhSHBYsFQw3NJ22P5tqemoyYTnk0oBBYchkkra3VHExkcQEU3il+NaRcgSChAw/N78ZCxPf/WOQGd0k37l6bgQShZQBCSYGduFANzvvCXZ/W0Gi8lQAkFLqSQEYXh4ZPR2c7w/23tSd62OuhrXRYQoJAVA5B2NDp4uUERLoAHnk1LIPLCiQE5BmoDOsHPHoQC2sQ3rWT3KBSVyKCEzmVMEFzXB6d67FmjWq/hjlYKkQi4JipyiI3WnA6xP3LpZLRfTupI5BAuI1ATz5J/xHfXxfme9Q8P1cj4dDwslcpFFExmTROJouDlx3jqsV1jMxnVALiTJHAMBBlPJbx7Uh2537ID1gvNpPaoKJfNMZhQDZvlAUon4scBApIXDCvPppB6VSqYPOmBQQrLQXaOTo3UAsJwx8LCslECWk8Gi5gotNH6i7pIEsJhP6sCFVGLALBFCUslSkx0Pjf2bvP0fElyaJf8nCAA=",
  dark: "data:image/webp;base64,UklGRn4EAABXRUJQVlA4THEEAAAvKUAIEM8GoY0kSZKjZ+8DcvwRTicNCZEkOZLkUbOCyfHHdy8SQhtJkiRH7cvk+AO8zfmP/5+/gVQqlTNcvt8vOZqn4zhSCUkIRFxzzY1KpaKESiKEEIlhGIkQwwExjAfFAUeIpOHJcOTAcCQvZl4IZjAGxjA0w8AYgThCsiAiBBIMIkJQBqIJRAQSbAybxWsGJlzz/v4zNMPMmtM5vxP8/7l4//8Mf++3n++b5yTBmNlzBAkhJGJBQhCTAyMog+PCWMwY+/+zzd3PYMz8fr8qj4gzbDZmDMZl4/Mcdy6+xIUUL1wSUUna+D/BMLY5T3o/3Th3HtmlO1+dYqXL5/32/X6pnM7zfvr7vPU8fL2egnLuGChq27ZGTuo4FRw2/LNM/iEfbHD3bJZAQ1PvkLp7U/9ruLQ41B13d3d3dw4n+bIXh/C+Ef134DaSIs10UQ/s4ScOPuSwwwcP4TAcOfSIYTxqsGcsyI7jkD347S+//fD8RTcdfUDf/gMwENedecntO59947NPv/jk8zee23Gb8QjSgh3H+0988POv37906VmH9u83APjj77dv3XjPjheffw67Pv73n788QwK0qmFnffjl9vNPvxgH9us/4M/fv3lzy33leOGVtz56/6vvDJVXJZj/1Dt7Fm/gDRfdOKiP8/Y/8/L2F1/YvfnpvfOOwbGmNi0A4djH92674Iz112/YeN5BHSdcM+uR+7fuuPuBBekpHjoM1WblmKVTHr3j/HPPPufcC++92QKue8FdmzdNXWlNL12tYBZPX3jB5Zfdsvm1H181Hq2MXbKwBDzUO1QOjmk0Z9qiTftef+/rn6wR8NThk0Yqr4rKVxCX9UyZcefDDz25f+67hmKELu2yykGdrinI1VdNmTh7Jh6bszJWH4UvTmCIyvVCdKCsTOJo1ow8QpLZKoYQqh5g62foqtaosT1T4pxRmtBC/EZTCAOKXhcFoKIrh7ejmEmUpIk1QUtCqzrwULuNhKvS6HRcFCMBidQi8BsOhOg7auVAZLLu6iuiPKmYjMViDZoBwk61k9QQMiOTNImRKyUtWn5oHWiorM6VICtRxAVjqFSGk6Rs0gSeDkLSCZQW42LVA5GLbYQloHyL1FrvRaqHFFWoun7YDPwq1FS3k9HLYpYeAJDDAurkmpbhiYZe/TuULGUeRwCgioX+ZTXDZql+bQWOYDKCcd5WmZWiGr6DBJ00gaHyDsiYpO2ipFxTDupfSymBaRiQCqSMGp0UsbqVOQiA6uePzG/azpNLQ6GzmTCNiXwZUKj9vZDQ+SHEdLZIfTrN2J6CQqFW1SD9QNY0pWyD4sQxSxO2u5fGy3qQgySLWG9h19qu0J7WgNrJzI1Ix3QX0fJ4mbq/0FZonR+s8tlkaMRYcWRKjme8YnI7Zw1FyVaILjZtCCOgobgMVe5eNlnfS6pnAOr7RiA+AAPSVevktRPitkI9MxHShW6NbQlpnLE1Hd+Tqw5J1kpo1Q7AECBKTVL1x+llgqwRSdvL/O//TwIA",
};
// Native order. Each division keeps its displayed label beside its duration.
const divisions = [
  ["1/64T", 1/24], ["1/64", 1/16], ["1/32T", 1/12],
  ["3/128", 3/32], ["1/32", 1/8], ["1/16T", 1/6],
  ["3/64", 3/16], ["1/16", 1/4], ["1/8T", 1/3],
  ["3/32", 3/8], ["1/8", 1/2], ["1/4T", 2/3],
  ["3/16", 3/4], ["1/4", 1], ["1/2T", 4/3],
  ["3/8", 1.5], ["1/2", 2], ["1/1T", 8/3],
  ["3/4", 3], ["1/1", 4], ["3/2", 6]
];
const defaults = {
  holdFree: 0, holdDivision: 1, holdSynced: false,
  releaseFree: 125, releaseDivision: 7, releaseSynced: true,
  audio: false, listening: false, bars: 4,
  threshold: -36, reduction: -6, lookahead: 0,
  points: [], initialBend: 0,
};
const timing = {
  hold: { x: 135, max: 250, last: 10, original: 40 },
  release: { x: 346, max: 1000, last: 20, original: 160 },
};
const ranges = { lookahead: [0, 10, .1, .09], threshold: [-72, 0, .5, .57], reduction: [-60, 0, .5, .46] };
const dialLabels = { hold: "Hold", release: "Release", lookahead: "Lookahead", threshold: "Threshold", reduction: "Reduction" };
const bounds = {
  shape: [47, 112, 388, 122],
  "dial-hold": [92, 299, 86, 85], "value-hold": [104, 386, 62, 16], "hold-sync": [178, 282, 27, 29],
  "dial-release": [303, 299, 86, 85], "value-release": [315, 386, 62, 16], "release-sync": [389, 282, 27, 29],
  midi: [571, 81, 52, 23], audio: [623, 81, 52, 23], listen: [687, 79, 26, 27],
  "dial-lookahead": [828, 80, 78, 24], "dial-threshold": [1018, 80, 78, 24], "dial-reduction": [1018, 232, 78, 24],
  "bar-1": [667, 381, 52, 22], "bar-2": [737, 381, 52, 22], "bar-3": [807, 381, 52, 22], "bar-4": [877, 381, 52, 22],
  theme: [38, 378, 27, 31],
  triggerArtwork: [570, 80, 106, 25],
};
const tips = {
  hold: "Delays recovery after the trigger ends.", release: "Sets the duration of the recovery shape.",
  lookahead: "Moves ducking earlier relative to sidechain audio.", threshold: "Sets the level at which sidechain audio triggers ducking.",
  reduction: "Sets the amount of gain reduction.",
};
const buttons = {}, dials = {}, readouts = {};
let state = { ...defaults, points: [] };
let renderPending = false;
const isTiming = (id) => Object.hasOwn(timing, id);
const synced = (id) => state[id + "Synced"];
const keyOf = (id) => isTiming(id) ? id + (synced(id) ? "Division" : "Free") : id;
const ms = (id) => synced(id) ? divisions[state[id + "Division"]][1] * 500 : state[id + "Free"];
const rangeOf = (id) => isTiming(id) ? (synced(id) ? [0, timing[id].last, 1, .13] : [0, timing[id].max, .1, timing[id].max / 155]) : ranges[id];
function format(id, value = state[keyOf(id)]) {
  if (isTiming(id)) return synced(id) ? divisions[value][0] : value.toFixed(1) + " ms";
  if (id === "reduction" && value === -60) return "−inf dB";
  return value.toFixed(1) + (id === "lookahead" ? " ms" : " dB");
}

function fill(x, y, w, h, color) {
  context.fillStyle = color;
  context.fillRect(x, y, w, h);
}

function paintReadout(value, x, baseline, color = "#f4f4f4", size = 11.9) {
  context.save();
  context.fillStyle = color;
  context.font = size + "px Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.fillText(value, x, baseline);
  context.restore();
}

function trace(path, color, width = 1, close = false) {
  context.beginPath();
  path.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
  if (close) {
    context.closePath();
    context.fillStyle = color;
    context.fill();
  } else {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }
}

function grid(x, y, w, h, cols, rows, color) {
  for (let i = 0; i <= cols; i++)
    trace([[x + w * i / cols, y], [x + w * i / cols, y + h]], color);
  for (let i = 0; i <= rows; i++)
    trace([[x, y + h * i / rows], [x + w, y + h * i / rows]], color);
}

let curveNodes = null;
function curve(t) {
  t = clamp(t, 0, 1);
  const nodes = curveNodes || [[0, 0, state.initialBend], ...state.points, [1, 1, 0]];
  let right = 1;
  while (right < nodes.length - 1 && nodes[right][0] < t) right++;
  const [x, y, bend] = nodes[right - 1];
  const [nextX, nextY] = nodes[right];
  const u = (t - x) / (nextX - x);
  const v = u + bend * u * (1 - u);
  return y + (nextY - y) * v * v * (3 - 2 * v);
}

function holdFraction() {
  return ms("hold") / (ms("hold") + ms("release") || 1);
}

function drawShape() {
  const [x, y, w, h] = bounds.shape;
  const bg = context.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, theme.dark ? "#2a2b2c" : "#f0eded");
  bg.addColorStop(1, theme.dark ? "#1c1d1e" : "#eeebeb");
  fill(x - 4, y - 4, w + 8, h + 8, bg);
  grid(x, y, w, h, 8, 4, theme.dark ? "#ffffff14" : "#00000012");
  const hold = holdFraction(), start = x + w * hold, span = w * (1 - hold);
  const path = [[x, y + h], ...Array.from({ length: 129 }, (_, i) => [start + span * i / 128, y + h * (1 - curve(i / 128))]), [x + w, y]];
  const accent = tint(colorDefault);
  trace([...path, [x + w, y + h]], tint("#54d2c823"), 1, true);
  trace(path, accent, 1.5);
  for (const [px, py] of [[0, 0], ...state.points, [1, 1]]) {
    context.beginPath();
    context.arc(start + span * px, y + h * (1 - py), 3.4, 0, Math.PI * 2);
    context.fillStyle = theme.dark ? "#262728" : "#f2efef";
    context.fill();
    context.strokeStyle = accent;
    context.stroke();
  }
}
// Fixed visual test pattern. The page never opens an audio device.
const hits = [[.07, .075, .88], [.23, .042, .72], [.34, .10, .94], [.53, .053, .78], [.65, .085, .84], [.83, .043, .70], [.91, .065, .92]];
function drawHistory() {
  const x = 501, w = 593, top = 106, lower = 258, h = 122;
  const accent = tint(colorDefault);
  const shade = context.createLinearGradient(0, top, 0, lower + h);
  shade.addColorStop(0, "#2e2f30");
  shade.addColorStop(1, "#1a1b1c");
  fill(x - 18, top, w + 19, h + 2, shade);
  fill(x - 18, lower - 2, w + 19, h + 4, shade);
  grid(x, top, w, h, state.bars * 2, 0, "#ffffff14");
  grid(x, lower, w, h, state.bars * 2, 5, "#ffffff14");
  const depth = state.reduction === -60 ? -96 : state.reduction;
  const scale = [4, 8, 12, 24, 48, 96].find(limit => -depth <= limit - Math.min(3, limit * .2)) ?? 96;
  const guide = lower + h * Math.min(.98, -depth * .85 / scale);
  for (let i = 0; i <= 5; i++)
    paintReadout(i === 5 ? "-inf" : String(-Math.round(i * scale / 5)), 493, lower + i * h / 5 + 3.3, "#eee", 9);
  context.setLineDash([3, 3]);
  trace([[x, guide], [x + w, guide]], "#ffffff70");
  const thresholdY = top + h * (-state.threshold / 72);
  if (state.audio)
    trace([[x, thresholdY], [x + w, thresholdY]], "#ffffff70");
  context.setLineDash([]);
  const history = [], gain = [];
  const duration = state.bars * 2000;
  const holdMs = ms("hold"), releaseMs = Math.max(1, ms("release"));
  for (let i = 0; i <= 593; i++) {
    const pos = i / 593 * state.bars / 4;
    let age = Infinity, peak = 0, end = 0;
    for (const [start, len, level] of hits) {
      if (pos >= start) {
        age = (pos - start) * 8000;
        end = len * 8000 * (state.audio ? clamp((state.threshold + 72) / 72, .12, .95) : 1);
        peak = level * Math.exp(-age / (len * 2900)) * (.78 + .15 * Math.sin(i * 1.9) + .06 * Math.sin(i * .37));
      }
    }
    const recovery = clamp((age - end - holdMs + (state.audio ? state.lookahead : 0)) / releaseMs, 0, 1);
    const measured = Number.isFinite(age) && age < duration ? curve(recovery) : 1;
    gain.push([x + i, lower + (guide - lower) * (1 - measured)]);
    history.push([x + i, top + h * (1 - clamp((72 + 20 * Math.log10(Math.max(.00025, peak))) / 72, 0, 1))]);
  }
  if (state.audio) {
    trace([[x, top + h], ...history, [x + w, top + h]], state.listening ? accent : "#96999a", 1, true);
    context.save();
    context.beginPath();
    context.rect(x, top, w, thresholdY - top);
    context.clip();
    trace([[x, top + h], ...history, [x + w, top + h]], accent, 1, true);
    context.restore();
  } else {
    for (const [start, len] of hits) {
      const left = start * 4 / state.bars, end = Math.min(1, (start + len) * 4 / state.bars);
      if (left >= 1)
        continue;
      for (const offset of [0, 18, 35].slice(0, 1 + Math.round(start * 8) % 3)) {
        fill(x + left * w, top + 88 - offset, (end - left) * w, 4, accent);
      }
    }
  }
  trace(gain, accent, 1.5);
}

// Copy a rectangle from the native theme at logical panel coordinates.
function patch(image, source, destination = source) {
  const [x, y, w, h] = source;
  const sx = widthOf(image) / W, sy = heightOf(image) / H;
  context.drawImage(image, x * sx, y * sy, w * sx, h * sy, ...destination);
}

function drawTrigger(image) {
  if (!state.audio) {
    // Mirror only the native selector artwork. Captions use the same anchors in either mode.
    const [x, , w] = bounds.triggerArtwork;
    context.save();
    context.translate(2 * x + w, 0);
    context.scale(-1, 1);
    patch(image, bounds.triggerArtwork);
    context.restore();
  }
  paintReadout("MIDI", 597, 97, state.audio ? "#f7f7f7" : "#131415");
  paintReadout("AUDIO", 649, 97, state.audio ? "#131415" : "#f7f7f7");
}

// Recolor the original antialiased note, not a replacement font glyph.
// The native artwork supplies the exact shape and the surrounding panel gradient.
// Each theme and accent is prepared once when it loads, never read back from the panel.
const syncIconRects = { hold: [181, 287, 22, 21], release: [391, 287, 22, 21] };
function prepareSyncIcons(assets, raw, name, target) {
  assets.syncIcons = {};
  const base = raw.base;
  const sx = widthOf(base) / W, sy = heightOf(base) / H;
  const luminance = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
  for (const [id, [x, y, w, h]] of Object.entries(syncIconRects)) {
    const left = Math.round(x * sx), top = Math.round(y * sy);
    const width = Math.round((x + w) * sx) - left;
    const height = Math.round((y + h) * sy) - top;
    const scratch = document.createElement("canvas");
    scratch.width = width;
    scratch.height = height;
    const scratchContext = scratch.getContext("2d", { willReadFrequently: true });
    scratchContext.drawImage(base, left, top, width, height, 0, 0, width, height);
    let region;
    try {
      region = scratchContext.getImageData(0, 0, width, height);
    } catch (error) {
      // Keep the native artwork unchanged if local-file canvas readback is blocked.
      if (error.name !== "SecurityError") throw error;
      return;
    }
    const pixels = region.data;
    const contrast = new Float32Array(width * height);
    const backgrounds = new Float32Array(width * height * 3);
    let peak = 0;
    for (let row = 0; row < height; row++) {
      const first = row * width * 4, last = first + (width - 1) * 4;
      for (let col = 0; col < width; col++) {
        const index = row * width + col, offset = index * 4;
        const fraction = col / Math.max(1, width - 1);
        const bg = backgrounds.subarray(index * 3, index * 3 + 3);
        for (let c = 0; c < 3; c++)
          bg[c] = pixels[first + c] + (pixels[last + c] - pixels[first + c]) * fraction;
        const delta = luminance(pixels[offset], pixels[offset + 1], pixels[offset + 2]) - luminance(...bg);
        // Light artwork has a dark note; dark artwork has a light note.
        contrast[index] = Math.max(0, name === "dark" ? delta : -delta);
        peak = Math.max(peak, contrast[index]);
      }
    }
    if (peak < 20) continue;
    for (let index = 0; index < contrast.length; index++) {
      if (contrast[index] <= 2) continue;
      const coverage = clamp(contrast[index] / peak, 0, 1);
      for (let c = 0; c < 3; c++) {
        const bg = backgrounds[index * 3 + c];
        pixels[index * 4 + c] = bg + (target[c] - bg) * coverage;
      }
    }
    scratchContext.putImageData(region, 0, 0);
    assets.syncIcons[id] = { image: scratch, rect: [left / sx, top / sy, width / sx, height / sy] };
  }
}

function drawSyncIcon(set, id) {
  const icon = synced(id) && set.syncIcons?.[id];
  if (icon) context.drawImage(icon.image, ...icon.rect);
}

function drawTiming(set, id) {
  const knob = timing[id];
  const x = knob.x, y = 343;
  const scale = (value) => Math.log1p(value / 10) / Math.log1p(knob.max / 10);
  const unit = synced(id) ? state[id + "Division"] / knob.last : scale(state[id + "Free"]);
  const [sx, sy, w, h, dx, dy] = set.layers[id + "Plate"];
  context.drawImage(set.sheet, sx, sy, w, h, dx, dy, w / 2, h / 2);
  const originalAngle = id === "hold" ? 0 : .56;
  context.save();
  context.translate(x, y);
  context.rotate(originalAngle + (unit - scale(knob.original)) * Math.PI * 1.52);
  context.strokeStyle = tint(theme.dark ? colorDefault : "#326a64");
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(0, -33);
  context.lineTo(0, -21);
  context.stroke();
  context.restore();
  const text = theme.dark ? "#f4f4f4" : "#161719";
  paintReadout(format(id), x + .5, 399, text);
  drawSyncIcon(set, id);
}

function render() {
  renderPending = false;
  const set = theme.assets;
  if (!set) return;
  const image = set.base;
  context.drawImage(image, 0, 0, W, H);
  curveNodes = [[0, 0, state.initialBend], ...state.points, [1, 1, 0]];
  drawShape();
  drawHistory();
  curveNodes = null;
  for (const id of Object.keys(timing)) drawTiming(set, id);
  drawTrigger(image);
  if (state.listening) {
    // Highlight the native headphone control, without replacing its icon.
    context.strokeStyle = tint(colorDefault);
    context.lineWidth = 1.4;
    context.beginPath();
    context.roundRect(689.5, 82.5, 20, 19, 5);
    context.stroke();
  }
  for (const [id, x, y] of [["lookahead", 866, 92], ["threshold", 1057, 92], ["reduction", 1057, 243]]) {
    paintReadout(format(id), x, y + 5, state.audio || id === "reduction" ? "#f7f7f7" : "#a4a6a6");
  }
  for (let i = 1; i <= 4; i++) {
    const x = 692 + (i - 1) * 70;
    paintReadout(i === 1 ? "1 BAR" : i + " BARS", x, 394.5, state.bars === i ? tint(colorDefault) : "#f7f7f7", 9.8);
  }
  canvas.hidden = false;
  document.querySelector(".poster").hidden = true;
}

function refresh() {
  for (const id of Object.keys(dials)) {
    const dial = dials[id];
    const [min, max] = rangeOf(id);
    const active = state.audio || !["lookahead", "threshold"].includes(id);
    dial.disabled = !active;
    dial.setAttribute("aria-valuemin", min);
    dial.setAttribute("aria-valuemax", max);
    dial.setAttribute("aria-valuenow", state[keyOf(id)]);
    dial.setAttribute("aria-valuetext", format(id));
    if (isTiming(id)) {
      buttons[id + "-sync"].setAttribute("aria-pressed", String(synced(id)));
      readouts[id].hidden = synced(id);
      readouts[id].setAttribute("aria-label", "Edit " + dialLabels[id] + " value, " + format(id));
    }
  }
  buttons.midi.setAttribute("aria-pressed", String(!state.audio));
  buttons.audio.setAttribute("aria-pressed", String(state.audio));
  buttons.listen.setAttribute("aria-pressed", String(state.listening));
  for (let i = 1; i <= 4; i++) buttons["bar-" + i].setAttribute("aria-pressed", String(state.bars === i));
  if (!renderPending) {
    renderPending = true;
    requestAnimationFrame(render);
  }
}

function commit(key, value) {
  if (state[key] === value) return;
  state[key] = value;
  refresh();
}

function hotspot(id, label, tip, rect) {
  const target = document.createElement("button");
  target.type = "button";
  target.id = id;
  target.className = "hotspot";
  target.setAttribute("aria-label", label);
  target.title = tip || label;
  position(target, rect);
  controls.append(target);
  return target;
}

function position(element, rect) {
  const [x, y, w, h] = rect;
  Object.assign(element.style, {
    left: (x / W * 100) + "%", top: (y / H * 100) + "%",
    width: (w / W * 100) + "%", height: (h / H * 100) + "%",
  });
}

function button(id, label, tip, action, rect = bounds[id]) {
  const target = hotspot(id, label, tip, rect);
  if (action) target.addEventListener("click", action);
  buttons[id] = target;
  return target;
}

function editValue(id, anchor) {
  const { form, input } = field(dialLabels[id], format(id), (text) => {
    const number = text.match(/^(-?\d+(?:\.\d+)?)\s*(ms|s)?$/i);
    if (!number) return false;
    const value = Number(number[1]) * (number[2]?.toLowerCase() === "s" ? 1000 : 1);
    commit(keyOf(id), round(clamp(value, 0, timing[id].max), 1));
    return true;
  });
  openPopup(anchor, [form], input);
  input.select();
}

function bindDial(id) {
  const target = hotspot("dial-" + id, dialLabels[id], tips[id], bounds["dial-" + id]);
  target.setAttribute("role", "slider");
  if (isTiming(id)) target.classList.add("round");
  target.setAttribute("aria-orientation", "vertical");
  let drag;
  const setValue = (value) => {
    const [min, max, step] = rangeOf(id);
    commit(keyOf(id), round(clamp(Math.round(value / step) * step, min, max), 1));
  };
  target.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || target.disabled) return;
    drag = { id: event.pointerId, y: event.clientY, start: state[keyOf(id)], scale: Math.max(.01, instrument.clientWidth / W) };
    target.setPointerCapture(event.pointerId);
  });
  target.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId || target.disabled) return;
    setValue(drag.start + (drag.y - event.clientY) * rangeOf(id)[3] / drag.scale / (event.shiftKey ? 5 : 1));
  });
  for (const stop of ["pointerup", "pointercancel", "lostpointercapture"]) target.addEventListener(stop, () => { drag = undefined; });
  target.addEventListener("dblclick", () => setValue(defaults[keyOf(id)]));
  target.addEventListener("keydown", (event) => {
    const delta = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[event.key];
    if (delta === undefined && !["Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const [min, max, step] = rangeOf(id);
    setValue(event.key === "Home" ? min : event.key === "End" ? max : state[keyOf(id)] + delta * step);
  });
  target.addEventListener("wheel", (event) => {
    if (document.activeElement !== target || target.disabled) return;
    event.preventDefault();
    setValue(state[keyOf(id)] + Math.sign(-event.deltaY) * rangeOf(id)[2]);
  }, { passive: false });
  dials[id] = target;
  if (isTiming(id)) {
    readouts[id] = button("value-" + id, "Edit " + dialLabels[id], "Enter a value in milliseconds.", (event) => editValue(id, event.currentTarget));
    readouts[id].setAttribute("aria-haspopup", "true");
    button(id + "-sync", dialLabels[id] + " Sync", "Syncs " + dialLabels[id] + " to the host tempo.", () => commit(id + "Synced", !synced(id)));
  }
}
for (const id of Object.keys(dialLabels)) bindDial(id);

function setMode(audio) {
  state.audio = audio;
  state.listening = false;
  refresh();
}
button("midi", "MIDI", "Triggers ducking from MIDI notes.", () => setMode(false));
button("audio", "Audio", "Triggers ducking from the external sidechain.", () => setMode(true));
button("listen", "Listen", "Auditions held MIDI notes or detected sidechain audio in the plug-in. The browser preview is visual only.", () => commit("listening", !state.listening));
for (let i = 1; i <= 4; i++) {
  button("bar-" + i, i + (i === 1 ? " bar" : " bars"), "Sets the display to " + i + (i === 1 ? " bar." : " bars."), () => commit("bars", i));
}

const shape = hotspot("recovery-shape", "Recovery shape", "Defines how the signal recovers after Hold. Double-click to add a point; right-click to remove a point or reset curvature.", bounds.shape);
shape.classList.add("shape");
function shapePosition(event) {
  const rect = shape.getBoundingClientRect();
  const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const y = 1 - clamp((event.clientY - rect.top) / rect.height, 0, 1);
  return [x, y, clamp((x - holdFraction()) / Math.max(.0001, 1 - holdFraction()), 0, 1)];
}

function nearestPoint(x, y) {
  const hold = holdFraction();
  return state.points.findIndex(([px, py]) => Math.hypot((hold + (1 - hold) * px - x) * 388, (py - y) * 122) < 10);
}
let shapeDrag;
shape.addEventListener("pointerdown", event => {
  if (event.button !== 0)
    return;
  const [x, y, t] = shapePosition(event);
  const index = nearestPoint(x, y);
  const segment = state.points.findIndex(([px]) => px > t);
  const left = state.points[(segment < 0 ? state.points.length : segment) - 1];
  shapeDrag = { index, left, y, bend: left ? left[2] : state.initialBend, hold: Math.hypot((x - holdFraction()) * 388, y * 122) < 10 };
  shape.setPointerCapture(event.pointerId);
});
shape.addEventListener("pointermove", event => {
  if (!shapeDrag || !shape.hasPointerCapture(event.pointerId))
    return;
  const [x, y, t] = shapePosition(event);
  const { index, left } = shapeDrag;
  if (shapeDrag.hold) {
    const value = clamp(x, 0, .95) * ms("release") / Math.max(.05, 1 - x);
    if (synced("hold")) {
      state.holdDivision = divisions.slice(0, timing.hold.last + 1).reduce((best, [, beats], i) => Math.abs(beats * 500 - value) < Math.abs(divisions[best][1] * 500 - value) ? i : best, 0);
    }
    else
      state.holdFree = round(clamp(value, 0, timing.hold.max), 1);
  }
  else if (index >= 0) {
    state.points[index][0] = clamp(t, (state.points[index - 1]?.[0] ?? 0) + .005, (state.points[index + 1]?.[0] ?? 1) - .005);
    state.points[index][1] = y;
  } else {
    const bend = clamp(shapeDrag.bend + (y - shapeDrag.y) * 2, -1, 1);
    if (left)
      left[2] = bend;
    else
      state.initialBend = bend;
  }
  refresh();
});
shape.addEventListener("lostpointercapture", () => { shapeDrag = null; });
shape.addEventListener("dblclick", event => {
  const [x, y, t] = shapePosition(event);
  if (state.points.length >= 12 || t <= .005 || t >= .995 || nearestPoint(x, y) >= 0 || state.points.some(([px]) => Math.abs(px - t) < .01))
    return;
  state.points.push([t, y, 0]);
  state.points.sort((a, b) => a[0] - b[0]);
  refresh();
});
shape.addEventListener("contextmenu", event => {
  event.preventDefault();
  const [x, y, t] = shapePosition(event);
  const index = nearestPoint(x, y);
  if (index >= 0)
    state.points.splice(index, 1);
  else {
    const next = state.points.findIndex(([px]) => px > t);
    const left = state.points[(next < 0 ? state.points.length : next) - 1];
    if (left)
      left[2] = 0;
    else
      state.initialBend = 0;
  }
  refresh();
});

bindAppearance(button("theme", "Appearance", "Changes the theme or accent color.", null));

refresh();
startPreview(instrument, {
  sources: {
    light: ["assets/light-base.webp", layerSheets.light],
    dark: ["assets/dark-base.webp", layerSheets.dark],
  },
  layers: layerData,
  prepare: prepareSyncIcons,
  onChange: refresh,
});
