"use strict";

// StepDelay browser preview. Shared helpers live in ../shared/preview.js.
// Native layout: control bounds, and sprite sheet entries as
// [sheet x, sheet y, width, height, panel x, panel y].
const nativeData = {"bounds":{"single-mode":[230,53,94,43],"dual-mode":[315,53,93,43],"kill":[744,93,94,57],"link":[415,169,69,45],"filter":[1380,167,36,21],"width-spread":[1019,167,36,21],"start-mode":[182,486,134,45],"interval-mode":[584,486,133,45],"echo-order":[403,486,93,45],"theme":[1507,501,39,45],"cycle-1":[62,93,93,57],"cycle-2":[146,93,93,57],"cycle-3":[230,93,94,57],"cycle-4":[315,93,93,57],"cycle-5":[399,93,93,57],"cycle-6":[483,93,94,57],"cycle-7":[568,93,93,57],"cycle-8":[652,93,93,57],"hit-sustain":[890,194,135,131],"value-sustain":[895,321,125,25],"hit-width":[1049,194,136,131],"value-width":[1054,321,126,25],"hit-lowCut":[1250,194,136,131],"value-lowCut":[1255,321,126,25],"hit-highCut":[1410,194,135,131],"value-highCut":[1415,321,125,25],"hit-ducking":[969,401,136,130],"value-ducking":[974,527,126,25],"hit-mix":[1330,401,136,130],"value-mix":[1336,527,125,25],"hit-threshold":[1150,401,135,130],"value-threshold":[1155,527,125,25],"hit-start":[149,264,200,200],"hit-interval":[551,264,199,200],"value-start":[186,452,126,25],"value-interval":[588,452,125,25],"cycle1":[65,96,87,51],"cycle2":[149,96,87,51],"cycle3":[233,96,88,51],"cycle4":[318,96,87,51],"cycle5":[402,96,87,51],"cycle6":[486,96,88,51],"cycle7":[571,96,87,51],"cycle8":[655,96,87,51]},"layers":{"light":{"lowCutPlate":[0,0,136,157,1250,194],"highCutPlate":[138,0,135,157,1410,194],"threshold0":[275,0,135,156,1150,401],"threshold24":[412,0,135,156,1150,401],"link0":[0,159,312,84,294,168],"killOn":[314,159,90,53,746,95],"cycle3":[406,159,88,51,233,96],"cycle6":[496,159,88,51,486,96],"cycle2":[0,245,87,51,149,96],"cycle4":[89,245,87,51,318,96],"cycle5":[178,245,87,51,402,96],"cycle7":[267,245,87,51,571,96],"cycle8":[356,245,87,51,655,96],"order1":[445,245,92,45,404,486],"order2":[0,298,92,45,404,486],"order3":[94,298,92,45,404,486],"orderDisabled":[188,298,92,45,404,486],"refreshArrow":[282,298,45,45,-22,-22],"single":[329,298,173,39,233,55],"startPlate":[504,298,12,34,243,283],"intervalPlate":[518,298,11,34,645,283],"filterOn":[531,298,49,29,1376,163],"spread1":[0,345,49,29,1016,163],"spread2":[51,345,49,29,1016,163],"spreadDisabled0":[102,345,49,29,1016,163],"spreadDisabled1":[153,345,49,29,1016,163],"spreadDisabled2":[204,345,49,29,1016,163],"sustainPlate":[255,345,11,25,952,209],"widthPlate":[268,345,22,22,1135,279],"duckingPlate":[292,345,21,22,998,486],"mixPlate":[315,345,21,22,1416,486]},"dark":{"lowCutPlate":[0,0,136,157,1250,194],"highCutPlate":[138,0,135,157,1410,194],"threshold0":[275,0,135,156,1150,401],"threshold24":[412,0,135,156,1150,401],"link0":[0,159,312,84,294,168],"killOn":[314,159,90,53,746,95],"cycle3":[406,159,88,51,233,96],"cycle6":[496,159,88,51,486,96],"cycle2":[0,245,87,51,149,96],"cycle4":[89,245,87,51,318,96],"cycle5":[178,245,87,51,402,96],"cycle7":[267,245,87,51,571,96],"cycle8":[356,245,87,51,655,96],"order1":[445,245,92,45,404,486],"order2":[0,298,92,45,404,486],"order3":[94,298,92,45,404,486],"orderDisabled":[188,298,92,45,404,486],"refreshArrow":[282,298,45,45,-22,-22],"single":[329,298,173,39,233,55],"startPlate":[504,298,12,34,243,283],"intervalPlate":[518,298,11,34,645,283],"filterOn":[531,298,49,29,1376,163],"spread1":[0,345,49,29,1016,163],"spread2":[51,345,49,29,1016,163],"spreadDisabled0":[102,345,49,29,1016,163],"spreadDisabled1":[153,345,49,29,1016,163],"spreadDisabled2":[204,345,49,29,1016,163],"sustainPlate":[255,345,11,25,952,209],"mixPlate":[268,345,22,22,1416,486],"widthPlate":[292,345,22,22,1135,279],"duckingPlate":[316,345,21,22,998,486]}},"refreshRotation":{"light":53,"dark":53}};
const { bounds, layers } = nativeData;
const canvas = $("panel");
const context = canvas.getContext("2d", { alpha: false });
const instrument = $("instrument");
const controls = $("controls");
const modeLabels = ["Straight", "Triplet", "Dotted", "Unsynced"];
const notes = [
  ["1/64", "1/32", "1/16", "1/8", "1/4", "1/2", "1/1"],
  ["1/64T", "1/32T", "1/16T", "1/8T", "1/4T", "1/2T", "1/1T"],
  ["3/128", "3/64", "3/32", "3/16", "3/8", "3/4", "3/2"],
];
const timeStops = [1, 10, 100, 500, 1000, 2000, 5000];
// Label centers and divisions mirror the native timing controls.
const timingLegendCenters = [[156,458], [120,364], [156,272], [248,232], [340,272], [376,364], [340,458]];
const millisecondLegends = timeStops.map(ms => ms >= 1000 ? ms / 1000 + "s" : ms + "ms");
const defaults = {
  startMode: 0, startNote: 3, startMs: 500, intervalMode: 0, intervalNote: 3, intervalMs: 500,
  cycles: 1, sustain: 50, filter: 0, lowCut: 20, highCut: 20000, refresh: 0, ducking: 0,
  threshold: -40, width: 100, order: 0, mix: 100, firstEchoFollowsTime: 1,
  single: 0, cycleMutes: 0, alternate: 0, widthSpread: 0, widthMinimum: 0,
};
const ranges = {
  sustain: [0, 100, 1], width: [0, 100, 1], lowCut: [20, 2000, .35], highCut: [2000, 20000, .5],
  ducking: [0, 100, 1], mix: [0, 100, 1], threshold: [-80, 0, 1],
};
const dialLabels = {
  start: "Start", interval: "Interval", sustain: "Sustain", width: "Width",
  lowCut: "Low Cut", highCut: "High Cut", ducking: "Ducking", mix: "Dry/Wet",
  threshold: "Refresh threshold",
};
const buttons = {};
const dials = {};
const readouts = {};
let state = { ...defaults };
let kill = false;
let renderPending = false;

const sideOf = (side) => side === "start" && state.firstEchoFollowsTime ? "interval" : side;
const modeOf = (side) => state[sideOf(side) + "Mode"];
const isTiming = (id) => id === "start" || id === "interval";
const spreadOn = () => !state.single && state.widthSpread > 0;
const mutableCycles = (count) => ((1 << (count - 1)) - 1) & ~1;

function timeFromUnit(unit) {
  const slot = unit * 6;
  const i = Math.min(5, Math.floor(slot));
  return timeStops[i] + (slot - i) * (timeStops[i + 1] - timeStops[i]);
}

function timeToUnit(value) {
  value = clamp(value, timeStops[0], timeStops[timeStops.length - 1]);
  const i = timeStops.findIndex((stop, index) => index > 0 && stop >= value) - 1;
  const slot = Math.max(0, i);
  return (slot + (value - timeStops[slot]) / (timeStops[slot + 1] - timeStops[slot])) / 6;
}

function keyOf(id) {
  return isTiming(id) ? sideOf(id) + (modeOf(id) === 3 ? "Ms" : "Note") : id;
}

function valueToUnit(id, value) {
  if (isTiming(id)) return modeOf(id) === 3 ? timeToUnit(value) : value / 6;
  const [low, high, skew] = ranges[id];
  return Math.pow(clamp((value - low) / (high - low), 0, 1), skew);
}

function unitToValue(id, value) {
  if (isTiming(id)) return modeOf(id) === 3 ? round(timeFromUnit(value), 1) : Math.round(value * 6);
  const [low, high, skew] = ranges[id];
  return round(low + (high - low) * Math.pow(value, 1 / skew), id === "threshold" ? 1 : 0);
}

function format(id, value) {
  if (id === "threshold") return state.refresh ? round(value, 1) + " dB" : "OFF";
  if (id === "lowCut" || id === "highCut") {
    if (!state.filter) return "OFF";
    return value >= 1000 ? round(value / 1000, 1) + " kHz" : Math.round(value) + " Hz";
  }
  if (id === "width" && spreadOn()) {
    return Math.round(Math.min(value, state.widthMinimum)) + "-" + Math.round(value) + "%";
  }
  if (isTiming(id)) {
    const mode = modeOf(id);
    if (mode !== 3) return notes[mode][value];
    return value >= 1000 ? (value / 1000).toFixed(2) + " s" : value.toFixed(1) + " ms";
  }
  return Math.round(value) + "%";
}

// Draw the indent over the native dial face, leaving the face stationary.
const dialCenters = { start: [249,364], interval: [650,364], sustain: [957,262],
  width: [1117,262], lowCut: [1318,262], highCut: [1478,262], ducking: [1037,468], mix: [1397,468] };
function patch(set, name) {
  const [sx, sy, w, h, x, y] = set.layers[name];
  context.drawImage(set.sheet, sx, sy, w, h, x, y, w, h);
}
function drawDial(set, id, unit) {
  patch(set, id + "Plate");
  const [cx, cy] = dialCenters[id];
  context.save();
  context.translate(cx, cy);
  context.rotate((unit - .5) * Math.PI * 1.5);
  const large = id === "start" || id === "interval";
  const lowerRow = id === "ducking" || id === "mix";
  const outerRadius = large ? 78 : lowerRow ? 48 : 49;
  const innerRadius = large ? 50 : lowerRow ? 31 : 32;
  context.strokeStyle = tint(theme.dark ? colorDefault : "#326a64");
  context.lineWidth = large ? 4 : 3;
  context.beginPath();
  context.moveTo(0, -outerRadius);
  context.lineTo(0, -innerRadius);
  context.stroke();
  context.restore();
}
function drawTiming(set, side, mode, value) {
  const unit = mode === 3 ? timeToUnit(value) : value / 6;
  drawDial(set, side, unit);
  const offset = side === "interval" ? 400 : 0;
  const legends = mode === 3 ? millisecondLegends : notes[mode];
  for (const [i, [x, y]] of timingLegendCenters.entries()) {
    const selected = mode === 3 ? Math.abs(value - timeStops[i]) < .001 : value === i;
    paintReadout(legends[i], x + offset, y + (y === 458 ? 10 : 9), selected ? tint(colorDefault) : "#f7f7f7");
  }
  const x = side === "interval" ? 650 : 249;
  paintReadout(modeLabels[mode].toUpperCase(), x, 515, "#f7f7f7");
  if (mode === 3) paintReadout(format(side, value), x, 470, "#f7f7f7");
}
function drawRefresh(set) {
  // Two exact native endpoint images; fill the circle continuously according to threshold.
  patch(set, "threshold0");
  const unit = valueToUnit("threshold", state.threshold);
  context.save();
  context.beginPath();
  context.rect(1150, 468 + 45 - 90 * unit, 135, 468 + 47 - (468 + 45 - 90 * unit));
  context.clip();
  patch(set, "threshold24");
  context.restore();
  context.save();
  context.translate(1217, 468);
  context.rotate(unit * nativeData.refreshRotation[theme.dark ? "dark" : "light"] * Math.PI / 180);
  patch(set, "refreshArrow");
  context.restore();
}

// Baselines are measured in native panel pixels, independent of the value's glyphs.
function paintReadout(text, x, baseline, color, opacity = 1) {
  context.save();
  context.font = "17px Arial, sans-serif";
  context.fillStyle = color;
  context.globalAlpha = opacity;
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.fillText(text, x, baseline);
  context.restore();
}

function render() {
  renderPending = false;
  const set = theme.assets;
  if (!set) return;
  context.drawImage(set.base, 0, 0);
  for (const side of ["start", "interval"]) {
    const mode = modeOf(side);
    const value = state[keyOf(side)];
    drawTiming(set, side, mode, value);
  }
  // The order button sits on the seam between the two timing crops.
  if (state.single || state.order || state.alternate) {
    patch(set, state.single ? "orderDisabled" : "order" + (state.order + 2 * state.alternate));
  }
  if (!state.firstEchoFollowsTime) patch(set, "link" + state.firstEchoFollowsTime);
  for (let i = 2; i <= state.cycles; i++) {
    if (!(state.cycleMutes & (1 << (i - 1)))) patch(set, "cycle" + i);
  }
  if (kill) patch(set, "killOn");
  if (state.single) patch(set, "single");
  if (state.single || state.widthSpread) {
    patch(set, (state.single ? "spreadDisabled" : "spread") + state.widthSpread);
  }
  if (state.filter) patch(set, "filterOn");
  const valueColor = theme.dark ? "#f7f7f7" : "#101010";
  for (const id of Object.keys(ranges)) {
    const filterDisabled = (id === "lowCut" || id === "highCut") && !state.filter;
    if (id === "threshold") {
      if (state.refresh) drawRefresh(set);
    } else if (!filterDisabled) {
      drawDial(set, id, valueToUnit(id, state[id]));
    }
    const x = id === "threshold" ? 1217 : dialCenters[id][0];
    const baseline = bounds["value-" + id][1] === 321 ? 339 : 546;
    paintReadout(format(id, state[id]), x, baseline, valueColor, filterDisabled ? .5 : 1);
  }
  canvas.hidden = false;
  $("poster").hidden = true;
}

function refresh() {
  for (const id of Object.keys(dials)) {
    const value = state[keyOf(id)];
    const range = isTiming(id) ? (modeOf(id) === 3 ? [1, 5000] : [0, 6]) : ranges[id];
    const active = !((id === "lowCut" || id === "highCut") && !state.filter);
    const dial = dials[id];
    dial.disabled = !active;
    dial.setAttribute("aria-valuemin", range[0]);
    dial.setAttribute("aria-valuemax", range[1]);
    dial.setAttribute("aria-valuenow", value);
    dial.setAttribute("aria-valuetext", format(id, value));
    readouts[id].disabled = !active || (id === "threshold" && !state.refresh);
    readouts[id].hidden = isTiming(id) && modeOf(id) !== 3;
    readouts[id].setAttribute("aria-label", "Edit " + dialLabels[id] + " value, " + format(id, value));
  }
  for (const id of ["start", "interval"]) {
    buttons[id + "-mode"].setAttribute("aria-label", dialLabels[id] + " mode, " + modeLabels[modeOf(id)]);
  }
  for (let i = 1; i <= 8; i++) {
    const muted = (state.cycleMutes & (1 << (i - 1))) !== 0;
    buttons["cycle-" + i].setAttribute("aria-pressed", String(i <= state.cycles && !muted));
    buttons["cycle-" + i].setAttribute("aria-label", "Cycle " + i + (muted ? ", muted" : ""));
  }
  const orderIndex = state.order + 2 * state.alternate;
  buttons["echo-order"].setAttribute("aria-label", "Echo order, " +
    ["left first", "right first", "alternate left first", "alternate right first"][orderIndex]);
  buttons["width-spread"].setAttribute("aria-label", "Stereo width, " + ["fixed", "widen", "narrow"][state.widthSpread]);
  buttons["echo-order"].disabled = buttons["width-spread"].disabled = Boolean(state.single);
  const flags = { filter: state.filter, link: state.firstEchoFollowsTime, "single-mode": state.single, "dual-mode": !state.single, kill };
  for (const [id, value] of Object.entries(flags)) buttons[id].setAttribute("aria-pressed", String(Boolean(value)));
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

function setDial(id, value, fromGesture = false) {
  if (id === "width" && spreadOn() && fromGesture) {
    value = Math.max(value, Math.min(state.width, state.widthMinimum));
  }
  commit(keyOf(id), value);
}

function hotspot(id, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.id = id;
  button.className = "hotspot";
  button.setAttribute("aria-label", label);
  button.title = label;
  controls.append(button);
  return button;
}

function position(element, rect) {
  const [x, y, w, h] = rect;
  Object.assign(element.style, {
    left: (x / 16) + "%", top: (y / 6) + "%",
    width: (w / 16) + "%", height: (h / 6) + "%",
  });
}

function button(id, label, action, rect = bounds[id]) {
  const target = hotspot(id, label);
  position(target, rect);
  target.addEventListener("click", action);
  buttons[id] = target;
  return target;
}

function editValue(id, anchor) {
  const value = state[keyOf(id)];
  const { form, input } = field(dialLabels[id], format(id, value), (text) => {
    if (id === "width" && spreadOn()) {
      const span = text.match(/^(\d+(?:\.\d+)?)\s*%?\s*[-–]\s*(\d+(?:\.\d+)?)\s*%?$/);
      if (span) {
        const max = clamp(Number(span[2]), 0, 100);
        commit("widthMinimum", Math.round(clamp(Number(span[1]), 0, max)));
        setDial(id, max);
        return true;
      }
    }
    const number = text.match(/^(-?\d+(?:\.\d+)?)\s*(kHz|Hz|k|ms|s|dB|%)?$/i);
    if (!number) return false;
    const unit = (number[2] ?? "").toLowerCase();
    const allowed = isTiming(id) ? ["ms", "s"] : id === "threshold" ? ["db"] :
      id.endsWith("Cut") ? ["hz", "khz", "k"] : ["%"];
    if (unit && !allowed.includes(unit)) return false;
    const typed = Number(number[1]) * (["s", "k", "khz"].includes(unit) ? 1000 : 1);
    if (id === "width" && spreadOn()) {
      commit("widthMinimum", Math.round(clamp(typed, 0, state.width)));
    } else {
      const [min, max] = isTiming(id) ? [1, 5000] : ranges[id];
      setDial(id, clamp(typed, min, max));
    }
    return true;
  });
  openPopup(anchor, [form], input);
  input.select();
}

function bindDial(id) {
  const target = hotspot("dial-" + id, dialLabels[id]);
  position(target, bounds["hit-" + id]);
  target.classList.add("round");
  target.setAttribute("role", "slider");
  target.setAttribute("aria-orientation", "vertical");
  if (id === "threshold") target.title = "Click to toggle Refresh. Drag to set the threshold.";
  let drag;
  const adjust = (delta) => {
    const unit = valueToUnit(id, state[keyOf(id)]) + delta;
    setDial(id, unitToValue(id, clamp(unit, 0, 1)), true);
  };
  target.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, y: event.clientY, x: event.clientX,
      start: valueToUnit(id, state[keyOf(id)]), moved: false };
    target.setPointerCapture(event.pointerId);
  });
  target.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = drag.y - event.clientY;
    if (Math.hypot(dx, dy) > 3) drag.moved = true;
    if (!drag.moved || (id === "threshold" && !state.refresh)) return;
    const distance = Math.max(56, instrument.clientWidth * .105) * (event.shiftKey ? 5 : 1);
    setDial(id, unitToValue(id, clamp(drag.start + dy / distance, 0, 1)), true);
  });
  target.addEventListener("pointerup", (event) => {
    if (drag?.id === event.pointerId && !drag.moved && id === "threshold") commit("refresh", 1 - state.refresh);
    drag = undefined;
  });
  target.addEventListener("pointercancel", () => { drag = undefined; });
  target.addEventListener("lostpointercapture", () => { drag = undefined; });
  target.addEventListener("click", (event) => {
    if (event.detail === 0 && id === "threshold") commit("refresh", 1 - state.refresh);
  });
  target.addEventListener("dblclick", () => {
    if (id !== "threshold") setDial(id, defaults[keyOf(id)], true);
  });
  target.addEventListener("keydown", (event) => {
    const delta = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[event.key];
    if (delta === undefined && !["Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (id === "threshold" && !state.refresh) return;
    if (event.key === "Home" || event.key === "End") {
      setDial(id, unitToValue(id, event.key === "Home" ? 0 : 1), true);
    } else adjust(delta / (isTiming(id) && modeOf(id) !== 3 ? 6 : 50));
  });
  target.addEventListener("wheel", (event) => {
    if (document.activeElement !== target || (id === "threshold" && !state.refresh)) return;
    event.preventDefault();
    adjust(Math.sign(-event.deltaY) / (isTiming(id) && modeOf(id) !== 3 ? 6 : 50));
  }, { passive: false });
  dials[id] = target;
  readouts[id] = button("value-" + id, "Edit " + dialLabels[id],
    (event) => editValue(id, event.currentTarget));
}

function muteCycle(i) {
  const bit = 1 << (i - 1);
  if (mutableCycles(state.cycles) & bit) commit("cycleMutes", state.cycleMutes ^ bit);
}

for (let i = 1; i <= 8; i++) {
  let hold;
  let held = false;
  const target = button("cycle-" + i, "Cycle " + i, () => {
    if (held) { held = false; return; }
    commit("cycleMutes", 0);
    commit("cycles", i);
  }, bounds["cycle" + i]);
  target.dataset.cycle = i;
  target.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    if (!held) muteCycle(i);
  });
  target.addEventListener("pointerdown", (event) => {
    held = false;
    if (event.pointerType === "touch") hold = setTimeout(() => { held = true; muteCycle(i); }, 450);
  });
  for (const stop of ["pointerup", "pointercancel", "pointerleave"]) {
    target.addEventListener(stop, () => clearTimeout(hold));
  }
  target.addEventListener("keydown", (event) => {
    if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
      event.preventDefault();
      muteCycle(i);
    }
  });
}

const killButton = button("kill", "Kill, hold to activate", () => {});
function setKill(active) { kill = active; refresh(); }
killButton.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  killButton.setPointerCapture(event.pointerId);
  setKill(true);
});
for (const stop of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) {
  killButton.addEventListener(stop, () => setKill(false));
}
for (const eventName of ["keydown", "keyup"]) {
  killButton.addEventListener(eventName, (event) => {
    if (![" ", "Enter"].includes(event.key)) return;
    event.preventDefault();
    setKill(eventName === "keydown");
  });
}

button("single-mode", "Single", () => commit("single", 1));
button("dual-mode", "Dual", () => commit("single", 0));
button("link", "Link Start to Interval", () => commit("firstEchoFollowsTime", 1 - state.firstEchoFollowsTime));
button("filter", "Filter", () => commit("filter", 1 - state.filter));
button("width-spread", "Stereo width mode", () => commit("widthSpread", (state.widthSpread + 1) % 3));
button("echo-order", "Echo order", () => {
  if (state.order) commit("alternate", 1 - state.alternate);
  commit("order", 1 - state.order);
});
for (const side of ["start", "interval"]) {
  const target = button(side + "-mode", dialLabels[side] + " mode", (event) => {
    const mode = modeOf(side);
    openPopup(event.currentTarget, modeLabels.map((label, value) =>
      choice(label, () => commit(sideOf(side) + "Mode", value), value === mode)));
  });
  target.setAttribute("aria-haspopup", "true");
}
for (const id of Object.keys(dialLabels)) bindDial(id);

bindAppearance(button("theme", "Appearance", () => {}));
window.addEventListener("blur", () => setKill(false));

startPreview(instrument, {
  sources: {
    light: ["assets/light-base.webp", "assets/light-layers.webp"],
    dark: ["assets/dark-base.webp", "assets/dark-layers.webp"],
  },
  layers,
  onChange: refresh,
});
