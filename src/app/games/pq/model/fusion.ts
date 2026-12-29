import type { ArcanaId, PersonaId } from './ids';

type ArcanaGrid = Readonly<Record<string, Readonly<Partial<Record<ArcanaId, ArcanaId>>>>>;

/**
 * Persona Q's two arcana charts, each expanded to a symmetric map
 * (`grid[a][b] === grid[b][a]`; a missing cell means no result).
 */
export interface FusionChart {
  /** The 21 arcana, in chart order. */
  readonly arcana: readonly ArcanaId[];
  /** Two-persona fusion. The diagonal is empty: same-arcana fusion has its own rule. */
  readonly normal: ArcanaGrid;
  /**
   * Three-persona fusion: the highest-level persona's arcana × the arcana the
   * other two make together. The diagonal maps each arcana to itself.
   */
  readonly triple: ArcanaGrid;
}

/** A fixed recipe: all of these personas at once make the result. */
export interface SpecialRecipe {
  readonly resultId: PersonaId;
  readonly ingredientIds: readonly PersonaId[];
}
