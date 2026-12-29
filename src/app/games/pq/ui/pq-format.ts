import type { Affinity, ElementVisual } from '../../../shared/element-visuals';
import type {
  Acquisition,
  AilmentId,
  ArcanaId,
  ElementId,
  InheritTypeId,
  PersonaKind,
  SkillCost,
  SkillElementId,
  Stats,
  UnlockGroup,
} from '../model';
import { AILMENT_ORDER, ELEMENT_ORDER } from '../model/ids';

/**
 * Display helpers for the PQ pages. Pure formatting — no Angular, no I/O —
 * so they unit-test directly and keep the templates thin.
 */

/** `hanged` → `Hanged Man`, the rest capitalised. */
export function arcanaLabel(arcana: ArcanaId | string): string {
  if (arcana === 'hanged') return 'Hanged Man';
  return arcana ? arcana[0].toUpperCase() + arcana.slice(1) : arcana;
}

export const SKILL_ELEMENT_LABEL: Readonly<Record<SkillElementId, string>> = {
  cut: 'Cut',
  bash: 'Bash',
  stab: 'Stab',
  fire: 'Fire',
  ice: 'Ice',
  elec: 'Electric',
  wind: 'Wind',
  light: 'Light',
  dark: 'Dark',
  almighty: 'Almighty',
  ailment: 'Ailment',
  recovery: 'Recovery',
  support: 'Support',
  navigation: 'Navigation',
  passive: 'Passive',
};

const visual = (id: SkillElementId): ElementVisual => ({ id, label: SKILL_ELEMENT_LABEL[id], abbrev: SKILL_ELEMENT_LABEL[id].slice(0, 3) });

/** The nine kinds of damage a shadow can resist. */
export const PQ_DAMAGE_ELEMENTS: readonly ElementVisual[] = ELEMENT_ORDER.map(visual);

/** The twelve elements a persona may refuse. Ailment, support and navigation skills go to anyone, so they are left off. */
export const PQ_INHERIT_ELEMENTS: readonly ElementVisual[] = (
  [...ELEMENT_ORDER, 'almighty', 'recovery', 'passive'] as const
).map(visual);

export const INHERIT_TYPE_LABEL: Readonly<Record<InheritTypeId, string>> = {
  phys: 'Physical',
  fire: 'Fire',
  ice: 'Ice',
  elec: 'Electric',
  wind: 'Wind',
  light: 'Light',
  dark: 'Dark',
  almighty: 'Almighty',
};

/** What a persona can take, as the `element → allowed` map the InheritMask renders. */
export function inheritRow(inherits: readonly SkillElementId[]): Readonly<Record<string, boolean>> {
  return Object.fromEntries(inherits.map((e) => [e, true]));
}

const AILMENT_LABEL: Readonly<Record<AilmentId, string>> = {
  sleep: 'Sleep',
  panic: 'Panic',
  poison: 'Poison',
  curse: 'Curse',
  paralysis: 'Paralysis',
  'strength-bind': 'Strength bind',
  'magic-bind': 'Magic bind',
  'agility-bind': 'Agility bind',
  down: 'Knock down',
  ko: 'Instant KO',
};

export const PQ_AILMENTS: readonly { id: AilmentId; label: string }[] = AILMENT_ORDER.map((id) => ({ id, label: AILMENT_LABEL[id] }));

/** A damage percentage as the shared affinity words. Within 10% of normal counts as neutral. */
export function affinityOf(percent: number): Affinity {
  if (percent < 0) return 'drain';
  if (percent === 0) return 'null';
  if (percent < 90) return 'resist';
  return percent > 110 ? 'weak' : 'neutral';
}

export function affinityRow(damage: Readonly<Record<ElementId, number>>): Readonly<Record<string, Affinity>> {
  return Object.fromEntries(ELEMENT_ORDER.map((e) => [e, affinityOf(damage[e])]));
}

export const KIND_LABEL: Readonly<Record<PersonaKind, string>> = {
  normal: 'Fusable',
  special: 'Special fusion',
};

export const UNLOCK_LABEL: Readonly<Record<UnlockGroup, string>> = {
  requests: 'Elizabeth’s requests',
  dlc: 'Downloadable content',
};

/** A shadow's five core stats, in the game's order. */
export const STAT_COLUMNS: readonly { key: keyof Stats; abbrev: string; label: string }[] = [
  { key: 'strength', abbrev: 'St', label: 'Strength' },
  { key: 'magic', abbrev: 'Ma', label: 'Magic' },
  { key: 'endurance', abbrev: 'En', label: 'Endurance' },
  { key: 'agility', abbrev: 'Ag', label: 'Agility' },
  { key: 'luck', abbrev: 'Lu', label: 'Luck' },
];

/** `{ type: 'sp', value: 6 }` → `6 SP`; leader skills cost gauge, `3 gauge`. */
export function formatSkillCost(cost: SkillCost | null): string {
  if (!cost) return '—';
  return `${cost.value} ${cost.type === 'gauge' ? 'gauge' : cost.type.toUpperCase()}`;
}

export function formatAcquisition(acq: Acquisition): string {
  return acq.kind === 'innate' ? 'Innate' : `Lv ${acq.level}`;
}

/** `12500` → `12,500` without pulling DecimalPipe into a chunk. */
export function formatNumber(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString('en-US') : '—';
}

/**
 * The greyed label for a skill a fusion result can't take: the refused
 * element, else the reason word, else null (eligible).
 */
export function inheritNote(
  reason: 'unique' | 'blocked-element' | 'already-known' | undefined,
  blocking: SkillElementId | undefined,
): string | null {
  switch (reason) {
    case 'unique':
      return 'Unique';
    case 'already-known':
      return 'Already known';
    case 'blocked-element':
      return blocking ? `Can't take ${SKILL_ELEMENT_LABEL[blocking]}` : 'Blocked';
    default:
      return null;
  }
}
