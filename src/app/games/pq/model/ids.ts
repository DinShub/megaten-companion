/**
 * Persona Q controlled vocabularies.
 *
 * The contract between `scripts/import/pq/` and the app: the importer emits
 * exactly these members and refuses anything else, so a value that reaches
 * `public/data/pq/` is assignable here.
 */

export type ArcanaId =
  | 'fool' | 'magician' | 'priestess' | 'empress' | 'emperor' | 'hierophant'
  | 'lovers' | 'chariot' | 'justice' | 'hermit' | 'fortune' | 'strength'
  | 'hanged' | 'death' | 'temperance' | 'devil' | 'tower' | 'star'
  | 'moon' | 'sun' | 'judgement';

/** Upstream's arcana order, which is also the fusion chart's. */
export const ARCANA_ORDER: readonly ArcanaId[] = [
  'fool', 'magician', 'priestess', 'empress', 'emperor', 'hierophant',
  'lovers', 'chariot', 'justice', 'hermit', 'fortune', 'strength',
  'hanged', 'death', 'temperance', 'devil', 'tower', 'star',
  'moon', 'sun', 'judgement',
] as const;

/** The nine kinds of damage a shadow can take more or less of, in upstream's order. */
export type ElementId = 'cut' | 'bash' | 'stab' | 'fire' | 'ice' | 'elec' | 'wind' | 'light' | 'dark';

export const ELEMENT_ORDER: readonly ElementId[] = [
  'cut', 'bash', 'stab', 'fire', 'ice', 'elec', 'wind', 'light', 'dark',
] as const;

export type SkillElementId =
  | ElementId | 'almighty' | 'ailment' | 'recovery' | 'support' | 'navigation' | 'passive';

export const SKILL_ELEMENT_ORDER: readonly SkillElementId[] = [
  ...ELEMENT_ORDER, 'almighty', 'ailment', 'recovery', 'support', 'navigation', 'passive',
] as const;

/** Ailments, the three binds, and the two knock-outs a shadow can resist. */
export type AilmentId =
  | 'sleep' | 'panic' | 'poison' | 'curse' | 'paralysis'
  | 'strength-bind' | 'magic-bind' | 'agility-bind' | 'down' | 'ko';

export const AILMENT_ORDER: readonly AilmentId[] = [
  'sleep', 'panic', 'poison', 'curse', 'paralysis', 'strength-bind', 'magic-bind', 'agility-bind', 'down', 'ko',
] as const;

/** The element a persona leans to. What it can take in a fusion is spelled out in `Persona.inherits`. */
export type InheritTypeId = 'phys' | 'fire' | 'ice' | 'elec' | 'wind' | 'light' | 'dark' | 'almighty';

export const INHERIT_TYPE_ORDER: readonly InheritTypeId[] = [
  'phys', 'fire', 'ice', 'elec', 'wind', 'light', 'dark', 'almighty',
] as const;

/** The two unlock toggles: Elizabeth's requests (on by default) and DLC (off). */
export type UnlockGroup = 'requests' | 'dlc';

export const UNLOCK_GROUPS: readonly UnlockGroup[] = ['requests', 'dlc'] as const;

/** The five labyrinths, in story order. */
export const LABYRINTH_ORDER: readonly string[] = [
  'You in Wonderland', 'Group Date Cafe', 'Evil Spirit Club', 'Inaba Pride Exhibit', 'Clock Tower',
] as const;

export type PersonaId = string;
export type SkillId = string;
export type ShadowId = string;

/** A shadow's five core stats. Personas in Persona Q have none. */
export interface Stats {
  readonly strength: number;
  readonly magic: number;
  readonly endurance: number;
  readonly agility: number;
  readonly luck: number;
}
