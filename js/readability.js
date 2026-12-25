// Stable map colors, with no dynamic screen-space lighting. Lift only genuinely dark swatches
// toward a lighter version of their original hue; keep bright palettes, hazards and terrain geometry intact.
const targets = {
  ground: [77, 90, 62], floor: [78, 89, 62], rock: [105, 73, 42],
  brick: [109, 76, 43], stair: [115, 80],
};
export function luma(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return NaN;
  const n = parseInt(hex.slice(1), 16);
  return .2126 * (n >> 16) + .7152 * ((n >> 8) & 255) + .0722 * (n & 255);
}
function lift(hex, target) {
  const y = luma(hex); if (!Number.isFinite(y) || y >= target) return hex;
  const n = parseInt(hex.slice(1), 16), k = (target - y) / (255 - y);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => Math.round(c + (255 - c) * k).toString(16).padStart(2, '0')).join('');
}
export function readableTheme(theme) {
  const result = { ...theme, clearLighting: true };
  for (const [key, floors] of Object.entries(targets)) {
    if (Array.isArray(theme[key])) result[key] = theme[key].map((color, i) => lift(color, floors[i] ?? floors.at(-1)));
  }
  return result;
}
