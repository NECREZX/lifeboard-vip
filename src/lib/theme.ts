/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserSettings, ThemeColor } from '../types';

export interface ThemePreset {
  id: ThemeColor | string;
  label: string;
  hex: string;
  description?: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'coral', label: 'Coral Sunset', hex: '#FF7777', description: 'Warna orisinal aplikasi' },
  { id: 'sakura', label: 'Sakura Pink', hex: '#EC4899', description: 'Pink cerah & energik' },
  { id: 'emerald', label: 'Emerald Mint', hex: '#10B981', description: 'Hijau segar menyejukkan' },
  { id: 'blue', label: 'Ocean Blue', hex: '#3B82F6', description: 'Biru laut modern' },
  { id: 'indigo', label: 'Royal Indigo', hex: '#6366F1', description: 'Indigo elegan & futuristik' },
  { id: 'amber', label: 'Sunset Amber', hex: '#F59E0B', description: 'Kuning keemasan hangat' },
  { id: 'violet', label: 'Purple Gem', hex: '#8B5CF6', description: 'Ungu mewah & kreatif' },
  { id: 'rose', label: 'Rose Wine', hex: '#F43F5E', description: 'Mawar merah karismatik' },
  { id: 'classic', label: 'Dark Obsidian', hex: '#0F172A', description: 'Hitam elegan minimalis' },
];

/**
 * Returns the resolved hexadecimal color code based on user settings.
 */
export function getEffectiveThemeColor(settings?: Partial<UserSettings> | null): string {
  if (!settings) return '#6366F1';
  
  if (settings.themeColor === 'custom' && settings.customAccentColor) {
    return normalizeHexColor(settings.customAccentColor);
  }

  const preset = THEME_PRESETS.find(p => p.id === settings.themeColor);
  if (preset) return preset.hex;

  if (settings.customAccentColor) {
    return normalizeHexColor(settings.customAccentColor);
  }

  return '#6366F1';
}

/**
 * Extracts RGB channels from a normalized hex color.
 */
function parseHexRgb(hexColor: string): { r: number; g: number; b: number } {
  const hex = normalizeHexColor(hexColor).replace('#', '');
  return {
    r: parseInt(hex.substring(0, 2), 16) || 0,
    g: parseInt(hex.substring(2, 4), 16) || 0,
    b: parseInt(hex.substring(4, 6), 16) || 0,
  };
}

/**
 * Returns perceived YIQ brightness (0-255).
 */
export function getColorYiq(hexColor: string): number {
  try {
    const { r, g, b } = parseHexRgb(hexColor);
    return (r * 299 + g * 587 + b * 114) / 1000;
  } catch {
    return 128;
  }
}

/**
 * Returns true when a color is light enough that white text/icons lose contrast.
 */
export function isLightThemeColor(hexColor: string, threshold = 170): boolean {
  return getColorYiq(hexColor) >= threshold;
}

/**
 * Returns true when a color is white, off-white, or very light gray that blends into a white page.
 */
export function isNearWhiteColor(hexColor: string, threshold = 220): boolean {
  return getColorYiq(hexColor) >= threshold;
}

/**
 * Returns a high-contrast accent color suitable for text, icons, and thin borders
 * placed directly on a standard card/page surface (white in light mode, dark in dark mode).
 * Preserves vivid presets and custom colors untouched while making white, light-gray,
 * pale pastel, or near-black custom colors clearly legible.
 */
export function getReadableAccentColor(hexColor: string, isDark = false): string {
  try {
    const normalized = normalizeHexColor(hexColor);
    const { r, g, b } = parseHexRgb(normalized);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);

    if (isDark) {
      // Very dark / black / dark slate becomes crisp white on dark surfaces
      if (yiq < 85) return '#ffffff';
      return normalized;
    }

    // White or neutral light/medium grays become crisp slate-700 on white surfaces
    if (chroma <= 45 && yiq >= 135) {
      return '#334155';
    }

    // Very bright saturated pastels (e.g. pale yellow, mint, sky) are darkened proportionally to keep their hue legible
    if (yiq >= 190) {
      const factor = Math.max(0.32, Math.min(0.62, 118 / yiq));
      const dr = Math.round(r * factor);
      const dg = Math.round(g * factor);
      const db = Math.round(b * factor);
      return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`;
    }

    return normalized;
  } catch {
    return isDark ? '#ffffff' : '#334155';
  }
}

/**
 * Returns a visible subtle tinted background for badges/chips on white or dark surfaces.
 */
export function getThemeSoftBg(hexColor: string, isDark = false, alpha = '1F'): string {
  const normalized = normalizeHexColor(hexColor);
  const { r, g, b } = parseHexRgb(normalized);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);

  if (isDark && yiq < 85) {
    return 'rgba(255, 255, 255, 0.14)';
  }
  if (!isDark && (yiq >= 190 || (chroma <= 45 && yiq >= 135))) {
    return 'rgba(15, 23, 42, 0.08)';
  }
  return `${normalized}${alpha}`;
}

/**
 * Returns a visible border color for accent badges/pills/buttons on white or dark surfaces.
 */
export function getThemeSoftBorder(hexColor: string, isDark = false, alpha = '40'): string {
  const normalized = normalizeHexColor(hexColor);
  const { r, g, b } = parseHexRgb(normalized);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);

  if (isDark && yiq < 85) {
    return 'rgba(255, 255, 255, 0.24)';
  }
  if (!isDark && (yiq >= 190 || (chroma <= 45 && yiq >= 135))) {
    return 'rgba(15, 23, 42, 0.18)';
  }
  return `${normalized}${alpha}`;
}

/**
 * Returns a subtle edge border when a filled theme surface (banner, circle button, primary CTA)
 * is close to the page background (near-white in light mode, near-black in dark mode).
 */
export function getThemeSurfaceBorder(hexColor: string, isDark = false): string | undefined {
  const yiq = getColorYiq(hexColor);
  if (!isDark && yiq >= 220) return '1px solid rgba(15, 23, 42, 0.14)';
  if (isDark && yiq <= 40) return '1px solid rgba(255, 255, 255, 0.18)';
  return undefined;
}

/**
 * Returns high-contrast text/icon color (#0f172a or #ffffff) based on background luminance.
 */
export function getThemeContrastColor(hexColor: string): string {
  try {
    return getColorYiq(hexColor) >= 170 ? '#0f172a' : '#ffffff';
  } catch {
    return '#ffffff';
  }
}

/**
 * Normalizes input hex string into valid 6-character '#RRGGBB'
 */
export function normalizeHexColor(input: string): string {
  if (!input) return '#FF7777';
  let clean = input.trim();
  if (!clean.startsWith('#')) clean = `#${clean}`;
  
  const raw = clean.replace('#', '');
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  if (raw.length >= 6) {
    return `#${raw.substring(0, 6)}`;
  }
  return clean;
}
