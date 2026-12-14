// Unified lookup for 300+ word unique editorial guides on every tool page.
import { TOOL_GUIDES_PART1 } from './toolGuidesCompress.js';
import { TOOL_GUIDES_PART2 } from './toolGuidesConvert.js';
import { TOOL_GUIDES_PART3 } from './toolGuidesCreative.js';

export const TOOL_GUIDES = {
  ...TOOL_GUIDES_PART1,
  ...TOOL_GUIDES_PART2,
  ...TOOL_GUIDES_PART3,
};

export function getToolGuide(slug) {
  return TOOL_GUIDES[slug] || null;
}
