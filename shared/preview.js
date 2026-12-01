"use strict";

// Shared by the Stolen Valor plug-in previews: popups, image loading, themes and
// accent colors. Each demo's own script draws its panel. No audio is processed.

const $ = (id) => document.getElementById(id);
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const round = (value, places = 0) => Number(value.toFixed(places));
const colorDefault = "#54d2c8";

// ---- Status line and popup menu

const popup = $("popup");
const statusLine = $("status");
let popupAnchor;

function announce(message) {
  statusLine.textContent = message;
  statusLine.hidden = !message;
}

function closePopup(restore = false) {
  if (!popupAnchor) return;
  popup.hidden = true;
  popupAnchor.setAttribute("aria-expanded", "false");
  if (restore) popupAnchor.focus({ preventScroll: true });
  popupAnchor = undefined;
}

function openPopup(anchor, children, focus) {
  if (popupAnchor === anchor) { closePopup(true); return; }
  closePopup();
  popup.replaceChildren(...children);
  popupAnchor = anchor;
  anchor.setAttribute("aria-expanded", "true");
  popup.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const x = clamp(rect.left, 8, Math.max(8, innerWidth - popup.offsetWidth - 8));
  const above = rect.bottom + popup.offsetHeight + 8 > innerHeight && rect.top > innerHeight - rect.bottom;
  const y = above ? rect.top - popup.offsetHeight - 4 : rect.bottom + 4;
  popup.style.left = x + "px";
  popup.style.top = clamp(y, 8, Math.max(8, innerHeight - popup.offsetHeight - 8)) + "px";
  (focus ?? popup.querySelector("button, input"))?.focus({ preventScroll: true });
}

function choice(label, select, checked) {
  const item = document.createElement("button");
  item.type = "button";
  item.textContent = label;
  if (checked !== undefined) item.setAttribute("aria-pressed", checked);
  item.addEventListener("click", () => { closePopup(true); select(); });
  return item;
}

function field(label, value, submit) {
  const form = document.createElement("form");
  const caption = document.createElement("label");
  caption.textContent = label;
  const input = document.createElement("input");
  input.type = "text";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.value = value;
  caption.append(input);
  const apply = document.createElement("button");
  apply.textContent = "Apply";
  form.append(caption, apply);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    input.setCustomValidity("");
    if (submit(input.value.trim())) closePopup(true);
    else {
      input.setCustomValidity("Enter a valid value.");
      input.reportValidity();
    }
  });
  input.addEventListener("input", () => input.setCustomValidity(""));
  return { form, input };
}

document.addEventListener("pointerdown", (event) => {
  if (popupAnchor && !popup.contains(event.target) && !popupAnchor.contains(event.target)) closePopup();
});
document.addEventListener("focusin", (event) => {
  if (popupAnchor && event.target !== popupAnchor && !popup.contains(event.target)) closePopup();
});
document.addEventListener("keydown", (event) => {
  if (!popupAnchor) return;
  if (event.key === "Escape") { event.preventDefault(); closePopup(true); return; }
  if (event.target.tagName === "INPUT" || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
  const items = [...popup.querySelectorAll("button, input")];
  const current = items.indexOf(document.activeElement);
  event.preventDefault();
  items[(current + items.length + (event.key === "ArrowDown" ? 1 : -1)) % items.length]?.focus();
});
// Scrolling anywhere moves the anchor, so close the popup rather than leave it floating.
document.addEventListener("scroll", (event) => {
  if (popupAnchor && !popup.contains(event.target)) closePopup();
}, { capture: true, passive: true });
window.addEventListener("resize", () => closePopup());
window.addEventListener("blur", () => closePopup());

// ---- Images

// Reuse the poster when it already holds the requested artwork, so it is downloaded once.
// A host page may map asset paths to other URLs through window.svPreviewAssets.
function image(path) {
  const poster = document.querySelector("#poster, .poster");
  const resolved = window.svPreviewAssets?.[path] || new URL(path, document.baseURI).href;
  if (poster && (poster.dataset.svAsset === path ||
      (poster.src === resolved && (poster.crossOrigin === "anonymous" ||
       new URL(resolved).origin === location.origin)))) {
    return poster.decode().then(() => poster);
  }
  return new Promise((resolve, reject) => {
    const asset = new Image();
    if (location.protocol !== "file:") asset.crossOrigin = "anonymous";
    asset.onload = () => resolve(asset);
    asset.onerror = () => reject(new Error(path));
    asset.src = resolved;
  });
}

const widthOf = (source) => source.naturalWidth || source.width;
const heightOf = (source) => source.naturalHeight || source.height;

// ---- Accent colors

// The native artwork uses one accent color. A custom accent shifts each pixel by how
// strongly it carries that accent, so antialiased edges and glows keep their shape.
const accentSource = [84, 210, 200];
const toRgb = (hex) => hex.slice(1, 7).match(/../g).map((channel) => parseInt(channel, 16));

function shiftAccent(pixels, offset, target) {
  const r = pixels[offset], g = pixels[offset + 1], b = pixels[offset + 2];
  const chroma = Math.min(g, b) - r;
  if (chroma < 4 || Math.abs(g - b) > Math.max(20, chroma * .42)) return;
  const amount = chroma / 116;
  for (let channel = 0; channel < 3; channel++) {
    pixels[offset + channel] += amount * (target[channel] - accentSource[channel]);
  }
}

// Colors the demos draw themselves get the same shift, so they match the artwork.
function tint(color) {
  if (theme.accent === colorDefault) return color;
  const rgb = toRgb(color);
  shiftAccent(rgb, 0, toRgb(theme.accent));
  return "#" + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("") + color.slice(7);
}

// Recolor an image once into a bitmap the canvas can draw without further work.
// Throws a SecurityError when the page is opened from a local file.
function recolor(source, target) {
  const scratch = document.createElement("canvas");
  scratch.width = widthOf(source);
  scratch.height = heightOf(source);
  const scratchContext = scratch.getContext("2d", { willReadFrequently: true });
  scratchContext.drawImage(source, 0, 0);
  const frame = scratchContext.getImageData(0, 0, scratch.width, scratch.height);
  for (let i = 0; i < frame.data.length; i += 4) shiftAccent(frame.data, i, target);
  scratchContext.putImageData(frame, 0, 0);
  return createImageBitmap(scratch);
}

// ---- Themes

// Each theme is a base panel image plus a sprite sheet of control states. A custom
// accent is applied to both once per theme and color, never per frame.
const theme = { dark: false, accent: colorDefault, assets: null };
let themeOptions;
const rawThemes = {};
const themeCache = new Map();
let themeRequest = 0;

function loadRawTheme(name) {
  if (!rawThemes[name]) {
    const [basePath, sheetPath] = themeOptions.sources[name];
    rawThemes[name] = Promise.all([image(basePath), image(sheetPath)])
      .then(([base, sheet]) => ({ base, sheet, layers: themeOptions.layers[name] }))
      .catch((error) => { delete rawThemes[name]; throw error; });
  }
  return rawThemes[name];
}

function themeAssets(name, accent) {
  const key = name + ":" + accent;
  if (!themeCache.has(key)) {
    const ready = loadRawTheme(name).then(async (raw) => {
      const target = toRgb(accent);
      const assets = accent === colorDefault ? { ...raw } : {
        ...raw,
        base: await recolor(raw.base, target),
        sheet: await recolor(raw.sheet, target),
      };
      themeOptions.prepare?.(assets, raw, name, target);
      return assets;
    });
    ready.catch(() => themeCache.delete(key));
    themeCache.set(key, ready);
  }
  return themeCache.get(key);
}

// Resolves false when a newer request replaced this one.
async function applyTheme(dark, accent) {
  const request = ++themeRequest;
  const assets = await themeAssets(dark ? "dark" : "light", accent).catch((error) => {
    if (request === themeRequest) throw error;
  });
  if (request !== themeRequest) return false;
  Object.assign(theme, { dark, accent, assets });
  // Keep the default artwork and the current custom accent; free older recolors.
  for (const [key, entry] of themeCache) {
    if (!key.endsWith(":" + colorDefault) && !key.endsWith(":" + accent)) {
      themeCache.delete(key);
      entry.then((old) => { old.base.close?.(); old.sheet.close?.(); }, () => {});
    }
  }
  themeOptions.onChange();
  return true;
}

async function changeAppearance(dark, accent) {
  try {
    await applyTheme(dark, accent);
  } catch (error) {
    announce(error?.name === "SecurityError"
      ? "Custom accent colors require an HTTP preview."
      : "This theme could not be loaded.");
  }
}

function bindAppearance(target) {
  target.setAttribute("aria-haspopup", "true");
  target.addEventListener("click", () => {
    const color = field("Accent color", theme.accent, (value) => {
      if (!/^#?[a-f0-9]{6}$/i.test(value)) return false;
      changeAppearance(theme.dark, ("#" + value.replace(/^#/, "")).toLowerCase());
      return true;
    });
    openPopup(target, [
      choice(theme.dark ? "Light theme" : "Dark theme", () => changeAppearance(!theme.dark, theme.accent)),
      color.form,
      choice("Reset appearance", () => changeAppearance(false, colorDefault)),
    ]);
  });
}

// options: sources { light: [base, sheet], dark: [base, sheet] }, layers { light, dark },
// onChange() to redraw, and optional prepare(assets, raw, name, targetRgb) for extra artwork.
function startPreview(instrument, options) {
  themeOptions = options;
  applyTheme(false, colorDefault).then(() => {
    instrument.inert = false;
    instrument.setAttribute("aria-busy", "false");
  }, () => {
    instrument.setAttribute("aria-busy", "false");
    announce("The interactive preview could not load.");
  });
}
