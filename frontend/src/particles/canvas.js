// Small canvas helpers shared by the particle fields.

const rgbOf = (text) => {
  const value = text.trim();
  if (value.startsWith('#')) {
    const full = value.length === 4 ? [...value.slice(1)].map(c => c + c).join('') : value.slice(1);
    return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
  }
  const parts = value.match(/[\d.]+/g) ?? [0, 0, 0];
  return parts.slice(0, 3).map(Number);
};

// The colours behind a list of token names, as they are right now, and whether the night theme is on.
export const readTokens = (tokens) => {
  const css = getComputedStyle(document.documentElement);
  return { slots: tokens.map(name => rgbOf(css.getPropertyValue(name))), night: document.documentElement.dataset.theme === 'dark' };
};

// Sizes a canvas to its box. Returns the pixel ratio it used, or 0 while the box has no size.
export const fitCanvas = (canvas, entries) => {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return 0;
  const real = window.devicePixelRatio || 1;
  const dpr = Math.min(real, 2);
  // Where the browser tells the true size in screen pixels, the canvas matches it exactly, so no dot is smeared by scaling.
  // A browser that reports a size that does not fit its own pixel ratio is not believed.
  const told = real <= 2 ? entries?.[0]?.devicePixelContentBoxSize?.[0] : null;
  const exact = told && Math.abs(told.inlineSize - rect.width * dpr) < 1.5 && Math.abs(told.blockSize - rect.height * dpr) < 1.5 ? told : null;
  canvas.width = exact ? exact.inlineSize : Math.round(rect.width * dpr);
  canvas.height = exact ? exact.blockSize : Math.round(rect.height * dpr);
  return dpr;
};
