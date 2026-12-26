export function finiteValue(value, fallback = 0) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return fallback;
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER ? n : fallback;
}

export function gradientColor(value, fallback) {
  return typeof value === 'string' && CSS.supports('color', value) && !value.includes('var(') ? value : fallback;
}

export const backgroundAngle = bg => finiteValue(bg.angle, 135);
