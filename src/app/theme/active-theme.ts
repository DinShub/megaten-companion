import { STORAGE_KEY_PREFIX } from '../core/storage/storage.service';
import type { GameDefinition, GameTheme } from '../games/game.model';

/** A game's theme with the player's variant, if it has any, already applied. */
export type ActiveTheme = GameTheme & { readonly variant?: string };

/** The storage key (unprefixed) a game's chosen variant lives under. */
export const variantKey = (gameId: string): string => `${gameId}-variant`;

/**
 * The theme to wear for a game: its own, or with variants, the chosen one's
 * accent. An unknown or missing choice falls back to the first variant, so a
 * stale stored id can't leave the app half-themed.
 */
export function resolveTheme(game: GameDefinition, chosen: string | null): ActiveTheme {
  const options = game.theme.variants?.options;
  if (!options) return game.theme;
  const option = options.find((o) => o.id === chosen) ?? options[0];
  return { ...game.theme, primary: option.primary, variant: option.id };
}

/**
 * The stored choice, read straight from `localStorage` because the bootstrap
 * preset is built before dependency injection exists. Everything after boot goes
 * through VariantService.
 */
export function storedVariant(gameId: string): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + variantKey(gameId));
    const data: unknown = raw === null ? null : (JSON.parse(raw) as { data?: unknown }).data;
    return typeof data === 'string' ? data : null;
  } catch {
    return null;
  }
}
