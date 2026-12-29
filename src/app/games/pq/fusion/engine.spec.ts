import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import type { FusionChart, Persona, Skill, SpecialRecipe } from '../model';
import { FusionEngine, summonCost } from './engine';
import type { FusionContext, FusionData, FusionOutcome } from './types';

/**
 * Golden suite for the PQ engine, against the **real committed datasets**.
 * Expectations are hand-derived from the committed data by applying the
 * upstream rules — so a flipped rounding direction, the wrong chart triple or
 * a wrong triple lead diverges from the literal.
 *
 *   magician: agathion 3 · orobas 8 · jack-frost 16 · hua-po 25 · pyro-jack 32 …
 *   emperor:  oberon 9 · setanta 18 · king-frost 25 …
 *   fortune:  empusa 5 · fortuna 26 · clotho 33 … atropos 59 (Norn is special)
 *   sun:      cu-sith 10 · phoenix 18 …
 *
 *   pair chart:   magician × justice → emperor · hanged × chariot → fortune
 *                 fool × chariot → hierophant · fool × justice → strength
 *                 fool × lovers → death
 *   triple chart: magician × hierophant → fortune · magician × strength → sun
 */
const repoRoot = fileURLToPath(import.meta.url).replace(/[\\/]src[\\/].*$/, '');
const load = <T>(name: string): T => JSON.parse(readFileSync(`${repoRoot}/public/data/pq/${name}.json`, 'utf8')) as T;

const DATA: FusionData = {
  personas: load<Persona[]>('personas'),
  skills: load<Skill[]>('skills'),
  fusionChart: load<FusionChart>('fusion-chart'),
  specialRecipes: load<SpecialRecipe[]>('special-recipes'),
};

const engine = new FusionEngine(DATA);
const DEFAULTS = { requests: true, dlc: false } as const;
const ctx = (over: Partial<FusionContext> = {}): FusionContext => ({
  protagonistLevel: 99,
  enforceLevelCap: true,
  unlockGroups: DEFAULTS,
  compendium: new Map(),
  ...over,
});

const fuse = (ids: string[], c = ctx()): FusionOutcome => engine.fuse(ids, c);

function expectResult(o: FusionOutcome, id: string, path: string): void {
  expect(o.ok).toBe(true);
  if (o.ok) {
    expect(o.resultId).toBe(id);
    expect(o.path).toBe(path);
  }
}

describe('PQ fusion engine: two personas', () => {
  it('different arcana: the chart arcana, rounded up from (a + b) / 2 + 0.5', () => {
    // magician × justice → emperor; (16 + 29) / 2 + 0.5 = 23 → king-frost (25)
    expectResult(fuse(['jack-frost', 'virtue']), 'king-frost', 'normal');
    expectResult(fuse(['virtue', 'jack-frost']), 'king-frost', 'normal');
  });

  it('clamps to the highest persona a chart can make, never a special', () => {
    // hanged × chariot → fortune; (74 + 79) / 2 + 0.5 = 77 → past atropos (59), and Norn doesn't count
    const o = fuse(['attis', 'futsunushi']);
    expectResult(o, 'atropos', 'normal');
    expect(o.ok && o.clampedToCeiling).toBe(true);
  });

  it('leaves DLC personas out until their group is on', () => {
    // fool × lovers → death; (61 + 68) / 2 + 0.5 = 65 → thanatos (70, DLC) or mahakala (78)
    expectResult(fuse(['shiki-ouji', 'ishtar']), 'mahakala', 'normal');
    expectResult(fuse(['shiki-ouji', 'ishtar'], ctx({ unlockGroups: { requests: true, dlc: true } })), 'thanatos', 'normal');
  });

  it('same arcana: the highest persona at or below (a + b) / 2 + 1, never an ingredient', () => {
    // (8 + 32) / 2 + 1 = 21 → jack-frost (16)
    expectResult(fuse(['orobas', 'pyro-jack']), 'jack-frost', 'same-arcana');
    // (3 + 8) / 2 + 1 = 6.5 → only agathion fits, and it is an ingredient
    const none = fuse(['agathion', 'orobas']);
    expect(none.ok).toBe(false);
    if (!none.ok) expect(none.code).toBe('empty-arcana-pool');
  });

  it('flags a result above your level only when the cap is enforced', () => {
    const capped = fuse(['jack-frost', 'virtue'], ctx({ protagonistLevel: 24 }));
    expect(capped.ok && capped.blockedByLevel).toBe(true);
    const free = fuse(['jack-frost', 'virtue'], ctx({ protagonistLevel: 24, enforceLevelCap: false }));
    expect(free.ok && free.blockedByLevel).toBe(false);
  });
});

describe('PQ fusion engine: three personas and specials', () => {
  it('the highest-level persona leads', () => {
    // slime × nata-taishi → fool × chariot → hierophant; jack-frost leads: magician × hierophant → fortune;
    // (1 + 7 + 16) / 3 + 4.25 = 12.25 → fortuna (26)
    const o = fuse(['slime', 'nata-taishi', 'jack-frost']);
    expectResult(o, 'fortuna', 'triple');
    if (o.ok) {
      expect(o.leadId).toBe('jack-frost');
      expect(o.intermediateArcana).toBe('hierophant');
    }
  });

  it('a tie for the lead goes to the earlier arcana', () => {
    // orobas (magician 8) and angel (justice 8) tie, so orobas leads. angel × slime → strength;
    // magician × strength → sun; (8 + 8 + 1) / 3 + 4.25 ≈ 9.92 → cu-sith (10)
    const o = fuse(['angel', 'slime', 'orobas']);
    expectResult(o, 'cu-sith', 'triple');
    if (o.ok) expect(o.leadId).toBe('orobas');
  });

  it('three of one arcana stay in it, skipping the ingredients', () => {
    // (3 + 8 + 16) / 3 + 4.25 = 13.25 → past jack-frost (16, an ingredient) to hua-po (25)
    expectResult(fuse(['agathion', 'orobas', 'jack-frost']), 'hua-po', 'triple');
  });

  it('special recipes win, in any order', () => {
    expectResult(fuse(['nebiros', 'belial']), 'alice', 'special');
    expectResult(fuse(['atropos', 'clotho', 'lachesis']), 'norn', 'special');
    expectResult(fuse(['king-frost', 'jack-frost', 'pyro-jack']), 'black-frost', 'special');
    const four = fuse(['pixie', 'slime', 'angel', 'anzu']);
    expect(four.ok).toBe(false);
    if (!four.ok) expect(four.code).toBe('no-special-recipe');
  });

  it('refuses a special whose request is not cleared', () => {
    const o = fuse(['warrior-zeus', 'seth'], ctx({ unlockGroups: { requests: false, dlc: false } }));
    expect(o.ok).toBe(false);
    if (!o.ok) expect(o.code).toBe('result-locked');
  });

  it('rejects duplicates and unknown ids', () => {
    expect(fuse(['pixie', 'pixie']).ok).toBe(false);
    expect(fuse(['pixie', 'nope']).ok).toBe(false);
  });
});

describe('PQ fusion engine: listings', () => {
  const key = (ids: readonly string[]) => [...ids].sort().join('+');

  it('reverse pairs include the forward example, and only make the target', () => {
    const recipes = engine.recipesFor('king-frost', ctx());
    expect(recipes.map((r) => key(r.ingredientIds))).toContain('jack-frost+virtue');
    for (const r of recipes) expect(fuse([...r.ingredientIds])).toMatchObject({ ok: true, resultId: 'king-frost' });
  });

  it('specials are listed on their own', () => {
    expect(engine.specialFor('norn')?.ingredientIds).toEqual(['clotho', 'lachesis', 'atropos']);
    expect(engine.specialFor('pixie')).toBeNull();
    expect(engine.triplesFor('norn', ctx())).toEqual([]);
  });

  it('the pruned triple scan finds exactly what trying every triple does', () => {
    // Low-level personas only, so the exhaustive side stays small. hua-po covers the
    // same-arcana step past ingredients, cu-sith an arcana pairs never reach.
    const pool = DATA.personas.filter((p) => p.level <= 20 && !p.unlock).map((p) => p.id);
    const inPool = new Set(pool);
    const expected = new Map<string, string[]>([['cu-sith', []], ['hua-po', []], ['fortuna', []]]);
    for (let i = 0; i < pool.length; i++)
      for (let j = i + 1; j < pool.length; j++)
        for (let k = j + 1; k < pool.length; k++) {
          const o = fuse([pool[i], pool[j], pool[k]]);
          if (o.ok && o.path === 'triple') expected.get(o.resultId)?.push(key([pool[i], pool[j], pool[k]]));
        }
    for (const [target, want] of expected) {
      const got = engine.triplesFor(target, ctx()).filter((r) => r.ingredientIds.every((id) => inPool.has(id)));
      expect(want.length).toBeGreaterThan(0);
      expect(got.map((r) => key(r.ingredientIds)).sort()).toEqual(want.sort());
    }
  });

  it('knows which arcana pairs of different arcana never reach', () => {
    const unreachable = DATA.fusionChart.arcana.filter((a) => !engine.pairsReach(a));
    expect(unreachable).toEqual(['fool', 'tower', 'moon', 'sun', 'judgement']);
  });

  it('forward listing covers every partner', () => {
    const from = engine.fusionsFrom('jack-frost', ctx());
    expect(from.some((r) => r.resultId === 'king-frost' && r.ingredientIds.includes('virtue'))).toBe(true);
  });
});

describe('PQ fusion engine: inheritance and cost', () => {
  it('blocks only the elements a persona refuses', () => {
    expect(engine.canInherit('jack-frost', 'agi')).toBe(false);
    expect(engine.canInherit('jack-frost', 'zio')).toBe(true);
    // Ailment, support and navigation skills go to anyone.
    expect(engine.canInherit('jack-frost', 'pulinpa')).toBe(true);
    // Unique skills go to no one.
    expect(engine.canInherit('jack-frost', 'endure')).toBe(false);
  });

  it('marks unique and already-known skills', () => {
    const pool = engine.inheritableSkills(['jack-frost', 'virtue'], 'king-frost', ctx());
    expect(pool.map((s) => s.skillId).sort()).toEqual(['arrow-rain', 'diarama', 'ice-wall', 'mabufu']);
    expect(pool.find((s) => s.skillId === 'diarama')?.eligible).toBe(true);
    // Angel starts with Dia, which Pixie also carries.
    const angel = engine.inheritableSkills(['pixie', 'jack-frost'], 'angel', ctx());
    expect(angel.find((s) => s.skillId === 'dia')?.reason).toBe('already-known');
  });

  it('prices a summon from HP, SP and innate skills', () => {
    // Jack Frost: 55 HP, 25 SP, two innate skills → floor(1200 + 105² / 2.5) × 2
    expect(summonCost(DATA.personas.find((p) => p.id === 'jack-frost')!)).toBe(11220);
  });
});
