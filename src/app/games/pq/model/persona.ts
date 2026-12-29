import type {
  AilmentId,
  ArcanaId,
  ElementId,
  InheritTypeId,
  PersonaId,
  ShadowId,
  SkillElementId,
  SkillId,
  Stats,
  UnlockGroup,
} from './ids';

/** Innate skills keep their upstream order; the rest are learned at a level. */
export type Acquisition =
  | { readonly kind: 'innate'; readonly order: number }
  | { readonly kind: 'level'; readonly level: number };

export type LearnedSkill = { readonly skillId: SkillId } & Acquisition;

/**
 * How a persona is obtained:
 *  - `normal`  — the arcana charts (two- or three-persona fusion) can produce it;
 *  - `special` — only by its fixed recipe.
 */
export type PersonaKind = 'normal' | 'special';

export interface PersonaUnlock {
  readonly group: UnlockGroup;
  readonly condition: string;
}

/**
 * A persona. In Persona Q it has no stats or affinities of its own: equipped as a
 * sub-persona, it adds HP, SP and skills to whoever carries it.
 */
export interface Persona {
  readonly id: PersonaId;
  readonly name: string;
  readonly arcana: ArcanaId;
  /** Base level. Compendium entries may register a higher one. */
  readonly level: number;
  /** HP and SP it adds at its base level. */
  readonly hp: number;
  readonly sp: number;
  /** Average HP and SP gained per level after that. */
  readonly hpGrowth: number;
  readonly spGrowth: number;
  readonly inheritType: InheritTypeId;
  /** Skill elements it can take in a fusion. */
  readonly inherits: readonly SkillElementId[];
  readonly learnedSkills: readonly LearnedSkill[];
  readonly kind: PersonaKind;
  readonly unlock: PersonaUnlock | null;
}

export interface ShadowDrop {
  readonly item: string;
  /** Drop rate, percent. */
  readonly chance: number;
  /** Only drops when the shadow is finished in a particular way, which upstream doesn't name. */
  readonly conditional: boolean;
}

export interface Shadow {
  readonly id: ShadowId;
  readonly name: string;
  /** Null for a FOE: the big shadows that walk the map have no arcana. */
  readonly arcana: ArcanaId | null;
  readonly level: number;
  readonly hp: number;
  readonly stats: Stats;
  readonly exp: number;
  /** Damage taken, percent: 100 is normal, 0 none, negative heals it. */
  readonly damage: Readonly<Record<ElementId, number>>;
  /** Chance of an ailment landing, percent of normal. */
  readonly ailments: Readonly<Record<AilmentId, number>>;
  readonly skillIds: readonly SkillId[];
  readonly drops: readonly ShadowDrop[];
  readonly labyrinth: string;
  /** Floors as upstream words them: `1-3`, `2, 4`. */
  readonly floors: string;
}
