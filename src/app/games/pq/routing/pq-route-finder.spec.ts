import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { FusionEngine, type FusionContext, type FusionData } from '../fusion';
import type { CompendiumEntry, FusionChart, Persona, Skill, SpecialRecipe } from '../model';
import { findRoutes, type RouteRequest, routeLeaves, routeSteps } from './pq-route-finder';

/** Route-finder behaviour against the real committed PQ data. */
const repoRoot = fileURLToPath(import.meta.url).replace(/[\\/]src[\\/].*$/, '');
const load = <T>(name: string): T => JSON.parse(readFileSync(`${repoRoot}/public/data/pq/${name}.json`, 'utf8')) as T;

const DATA: FusionData = {
  personas: load<Persona[]>('personas'),
  skills: load<Skill[]>('skills'),
  fusionChart: load<FusionChart>('fusion-chart'),
  specialRecipes: load<SpecialRecipe[]>('special-recipes'),
};
const engine = new FusionEngine(DATA);

function ctx(entries: CompendiumEntry[], level = 30): FusionContext {
  return {
    protagonistLevel: level,
    enforceLevelCap: true,
    unlockGroups: { requests: true, dlc: false },
    compendium: new Map(entries.map((e) => [e.personaId, e] as const)),
  };
}

const req = (over: Partial<RouteRequest>): RouteRequest => ({
  targetId: 'king-frost',
  skillIds: [],
  objective: 'fewest-steps',
  maxDepth: 3,
  pool: 'compendium',
  ...over,
});

// Jack Frost (Magician 16) + Virtue (Justice 29) → King Frost (Emperor 25).
const OWNED: CompendiumEntry[] = [
  { personaId: 'jack-frost', level: 18, skillIds: ['mabufu', 'bufula', 'ice-boost'] },
  { personaId: 'virtue', level: 29, skillIds: ['diarama', 'arrow-rain'] },
  { personaId: 'pixie', level: 2, skillIds: ['dia', 'zio'] },
];

describe('PQ route finder', () => {
  it('finds a one-fusion route from owned personas, and every step really fuses', () => {
    const c = ctx(OWNED);
    const res = findRoutes(engine, DATA, c, req({}));
    expect(res.routes.length).toBeGreaterThan(0);
    for (const route of res.routes) {
      for (const step of routeSteps(route.tree)) {
        const ids = step.ingredients.map((n) => (n.kind === 'leaf' ? n.personaId : n.resultId));
        const o = engine.fuse(ids, c);
        expect(o.ok && o.resultId).toBe(step.resultId);
      }
      expect(routeLeaves(route.tree).every((l) => l.owned)).toBe(true);
    }
    expect(res.routes[0].steps).toBe(1);
  });

  it('carries a wanted skill the result can inherit', () => {
    const best = findRoutes(engine, DATA, ctx(OWNED), req({ skillIds: ['diarama'] })).routes[0];
    expect(best.complete).toBe(true);
    expect(routeLeaves(best.tree).map((l) => l.personaId)).toContain('virtue');
  });

  it('says when nothing in the pool knows a wanted skill', () => {
    const res = findRoutes(engine, DATA, ctx(OWNED), req({ skillIds: ['mabufudyne'] }));
    expect(res.routes[0].assignments[0].reason).toContain('Nothing in your pool knows');
  });

  it('refuses a target above the protagonist level, and a special recipe', () => {
    expect(findRoutes(engine, DATA, ctx(OWNED, 10), req({})).problems[0]).toContain('above yours');
    expect(findRoutes(engine, DATA, ctx(OWNED), req({ targetId: 'norn' })).problems[0]).toContain('special fusion of 3 personas');
  });

  it('reports an empty pool rather than inventing material', () => {
    const res = findRoutes(engine, DATA, ctx([]), req({}));
    expect(res.routes).toEqual([]);
    expect(res.problems[0]).toContain('from your compendium');
  });

  it('uses fusable personas at or below the protagonist level when allowed', () => {
    const res = findRoutes(engine, DATA, ctx([], 30), req({ pool: 'available', maxDepth: 2 }));
    expect(res.routes.length).toBeGreaterThan(0);
    for (const leaf of res.routes.flatMap((r) => routeLeaves(r.tree))) {
      const p = DATA.personas.find((x) => x.id === leaf.personaId)!;
      expect(leaf.owned).toBe(false);
      expect(p.kind).toBe('normal');
      expect(p.level).toBeLessThanOrEqual(30);
    }
  });

  it('never uses the same persona twice in one tree', () => {
    const res = findRoutes(engine, DATA, ctx([], 45), req({ pool: 'available', targetId: 'thoth', maxDepth: 3 }));
    for (const route of res.routes) {
      const leaves = routeLeaves(route.tree).map((l) => l.personaId);
      expect(new Set(leaves).size).toBe(leaves.length);
    }
  });

  it('uses three personas for an arcana that pairs never reach', () => {
    // Orobas + Angel + Slime → Cu Sith (Sun 10), the engine spec's example.
    const c = ctx([
      { personaId: 'orobas', level: 8, skillIds: [] },
      { personaId: 'angel', level: 8, skillIds: ['garu'] },
      { personaId: 'slime', level: 1, skillIds: [] },
    ]);
    const res = findRoutes(engine, DATA, c, req({ targetId: 'cu-sith', skillIds: ['garu'], maxDepth: 1 }));
    expect(res.routes.length).toBe(1);
    expect(res.routes[0].steps).toBe(1);
    expect(res.routes[0].complete).toBe(true);
    expect(routeLeaves(res.routes[0].tree).map((l) => l.personaId).sort()).toEqual(['angel', 'orobas', 'slime']);
  });
});
