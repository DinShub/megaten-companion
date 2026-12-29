import type { PersonaId, SkillElementId, SkillId } from './ids';

/** Physical skills cost HP, most others SP, and leader skills part of the leader gauge. */
export interface SkillCost {
  readonly type: 'sp' | 'hp' | 'gauge';
  readonly value: number;
}

export interface Skill {
  readonly id: SkillId;
  readonly name: string;
  readonly element: SkillElementId;
  readonly cost: SkillCost | null;
  /** '1 foe', 'All allies', 'Self', … */
  readonly target: string;
  /** Effect text, rendered at import exactly as upstream renders it. */
  readonly description: string;
  /** Upstream rank > 89 ⇒ never inheritable. */
  readonly unique: boolean;
  /** The personas whose skill card carries this skill; empty when none does. */
  readonly cardPersonaIds: readonly PersonaId[];
}
