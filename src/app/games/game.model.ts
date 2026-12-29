import type { Routes } from '@angular/router';

/**
 * The multi-game seam (§9.2). Shared UI — the app shell, routing, the data
 * service — reads only this interface; nothing outside `games/<id>/` names a
 * specific game. Adding a game means a new folder, new data, and a registry entry,
 * with no change to shared code.
 *
 * The seam is intentionally thin: interfaces and namespacing only. The fusion
 * engine factory (§9.2 sketch) is added here in Phase 5, against a real engine.
 */
export type GameFeature =
  | 'fusion'
  | 'compendium'
  | 'personas'
  | 'shadows'
  | 'skills'
  | 'classroom'
  | 'demons'
  | 'magatama';

/**
 * A primitive colour ramp from the base theme palette, naming the game's primary
 * accent (§4.8). Each SMT game has an iconic colour — P5R red, P3R blue — so the
 * accent is a per-game property here rather than a global constant. The theme
 * layer expands the name into the `--p-primary-*` ramp; nothing else needs to
 * know the concrete colour.
 *
 * `ember` (a burnt, dark orange), `spot` (a print spot blue) and Persona Q's two
 * team colours (`p3-blue`, `p4-gold`) are app-defined ramps — see app-preset; the rest are Lara's base primitives.
 */
export type PrimaryColor =
  | 'ember'
  | 'spot'
  | 'p3-blue'
  | 'p4-gold'
  | 'red'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'emerald'
  | 'teal'
  | 'cyan'
  | 'sky'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'purple'
  | 'fuchsia'
  | 'pink'
  | 'rose';

/**
 * A game's whole visual language — typefaces, surfaces, panel shapes, motion —
 * not just its colour. Each game gets a skin designed for it; adding a game means
 * designing a new skin (a `theme/skins/` entry plus its `styles/skins/` partial).
 *
 * - `calling-card` — graphic pop: cut-corner paper panels, hard accent shadows,
 *   slanted tabs, halftone, ransom-letter titles (P5R).
 * - `comp` — the demon-summoning program: accent phosphor on a dark terminal,
 *   box-drawn panels, monospace data, a terse system voice (Nocturne).
 * - `midnight-channel` — a late-night broadcast in the rain: violet-black room,
 *   the result on a CRT set, condensed broadcast type, a yellow ticker (P4G).
 * - `abyss` — deep water: bright blue at the surface darkening to the deep, light
 *   rays, frosted-glass panels, and the result as one solid white card that
 *   surfaces (P3R).
 * - `guidebook` — a Japanese strategy guide of the PS1 era: a two-ink paper sheet
 *   on a dark desk, katakana over names, data boxes and a thumb index (SMT1).
 * - `two-teams` — the crossover: a screen split between Persona 3's blue and
 *   Persona 4's yellow with the result on a black card over the seam. The player
 *   picks a side, which moves the split and sets the accent (Persona Q).
 */
export type GameSkin = 'calling-card' | 'comp' | 'midnight-channel' | 'abyss' | 'guidebook' | 'two-teams';

/** One look a player can pick within a game: an accent under the same skin. */
export interface ThemeVariant {
  readonly id: string;
  readonly label: string;
  readonly primary: PrimaryColor;
}

/** A game's visual identity (§4.8). */
export interface GameTheme {
  /** Drives the PrimeNG primary ramp and every `--p-primary-*` accent. */
  readonly primary: PrimaryColor;
  /** The skin the whole app wears while this game is active. */
  readonly skin: GameSkin;
  /**
   * Optional looks to choose between, the first being the default. The choice is
   * stored under `<id>-variant`, which the game lists in `storedData`; skins read
   * it as `data-variant` on `<html>`.
   */
  readonly variants?: {
    /** Names the choice, e.g. "Your team". */
    readonly label: string;
    readonly options: readonly ThemeVariant[];
  };
}

/**
 * One value a game persists through the storage layer, as the whole-app backup
 * sees it. The backup is game-agnostic: it copies stored envelopes by key and
 * relies on the game to say which keys are its, which schema version it writes,
 * and whether a payload is one its store can load.
 */
export interface StoredValue {
  /** The storage key (unprefixed), exactly as the game's store uses it. */
  readonly key: string;
  /** The schema version the game's store writes. A backup holding a newer one is refused. */
  readonly version: number;
  /** Human label for the restore summary, e.g. "P5R compendium". */
  readonly label: string;
  /** A readable reason the payload can't be loaded, or null when it can. */
  readonly validate: (data: unknown) => string | null;
  /** Optional short description of the payload for the restore summary, e.g. "12 personas". */
  readonly summarize?: (data: unknown) => string;
}

export interface GameDefinition {
  /** URL segment and registry key (the game's short id). */
  readonly id: string;
  /** Full display name for the title bar. */
  readonly title: string;
  /** Compact label for tight spots (toolbar brand, chips). */
  readonly shortTitle: string;
  /** Which feature areas this game supports; drives the nav. */
  readonly features: readonly GameFeature[];
  /** The game's accent colour, applied when it becomes the active game. */
  readonly theme: GameTheme;
  /** Dataset name → static asset path (relative, so a base-href deploy works). */
  readonly dataManifest: Readonly<Record<string, string>>;
  /** The game's own child routes, mounted by the app under `/<id>/*`. */
  readonly routes: Routes;
  /** Everything the game persists — what a whole-app backup carries for it. */
  readonly storedData: readonly StoredValue[];
}
