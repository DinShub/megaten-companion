import { convertToParamMap } from '@angular/router';

import type { Persona } from '../../model';
import {
  DEFAULT_PERSONA_FILTER,
  type PersonaFilter,
  filterPersonas,
  isPersonaFilterActive,
  parsePersonaFilter,
  serializePersonaFilter,
  sortPersonas,
} from './persona-filter';

function persona(over: Partial<Persona> & Pick<Persona, 'id' | 'name' | 'arcana' | 'level'>): Persona {
  return {
    inheritType: 'phys',
    hp: 10,
    sp: 10,
    hpGrowth: 1,
    spGrowth: 0.5,
    inherits: ['ice', 'elec', 'passive'],
    learnedSkills: [],
    kind: 'normal',
    unlock: null,
    ...over,
  };
}

const PIXIE = persona({ id: 'pixie', name: 'Pixie', arcana: 'lovers', level: 2, inheritType: 'ice', sp: 17 });
const JACK = persona({ id: 'jack-frost', name: 'Jack Frost', arcana: 'magician', level: 16, inheritType: 'ice', hp: 55, inherits: ['cut', 'ice', 'elec'] });
const SLIME = persona({ id: 'slime', name: 'Slime', arcana: 'fool', level: 1, inherits: ['cut', 'bash'] });
const KAGUYA = persona({ id: 'kaguya', name: 'Kaguya', arcana: 'moon', level: 16, inheritType: 'light', unlock: { group: 'dlc', condition: 'Kaguya DLC' } });
const ALICE = persona({ id: 'alice', name: 'Alice', arcana: 'death', level: 58, inheritType: 'dark', kind: 'special' });
const ALL = [ALICE, JACK, KAGUYA, PIXIE, SLIME];

const f = (over: Partial<PersonaFilter>): PersonaFilter => ({ ...DEFAULT_PERSONA_FILTER, ...over });
const ids = (list: readonly Persona[]) => list.map((d) => d.id);

describe('persona filter', () => {
  it('matches name or arcana text', () => {
    expect(ids(filterPersonas(ALL, f({ search: 'frost' })))).toEqual(['jack-frost']);
    expect(ids(filterPersonas(ALL, f({ search: 'magician' })))).toEqual(['jack-frost']);
  });

  it('filters by arcana and by kind or unlock group', () => {
    expect(ids(filterPersonas(ALL, f({ arcana: ['fool'] })))).toEqual(['slime']);
    expect(ids(filterPersonas(ALL, f({ availability: ['special'] })))).toEqual(['alice']);
    expect(ids(filterPersonas(ALL, f({ availability: ['dlc'] })))).toEqual(['kaguya']);
  });

  it('keeps personas of any chosen element', () => {
    expect(ids(filterPersonas(ALL, f({ inherits: ['ice', 'light'] }))).sort()).toEqual(['jack-frost', 'kaguya', 'pixie']);
  });

  it('keeps personas that can take every chosen skill element', () => {
    expect(ids(filterPersonas(ALL, f({ takes: ['cut'] }))).sort()).toEqual(['jack-frost', 'slime']);
    expect(ids(filterPersonas(ALL, f({ takes: ['cut', 'ice'] })))).toEqual(['jack-frost']);
  });

  it('restricts to owned personas', () => {
    expect(ids(filterPersonas(ALL, f({ owned: true }), new Set(['pixie'])))).toEqual(['pixie']);
  });

  it('sorts by arcana in chart order, then level, and by HP and SP', () => {
    expect(ids(sortPersonas(ALL, f({ sort: 'arcana' })))).toEqual(['slime', 'jack-frost', 'pixie', 'alice', 'kaguya']);
    expect(ids(sortPersonas(ALL, f({ sort: 'level', dir: 'desc' })))[0]).toBe('alice');
    expect(ids(sortPersonas(ALL, f({ sort: 'hp', dir: 'desc' })))[0]).toBe('jack-frost');
    expect(ids(sortPersonas(ALL, f({ sort: 'sp', dir: 'desc' })))[0]).toBe('pixie');
  });

  it('round-trips through the URL and drops defaults', () => {
    const state = f({ search: 'pix', arcana: ['magician', 'fool'], inherits: ['ice'], levelMin: 3, takes: ['cut', 'ice'], owned: true, sort: 'name', dir: 'desc' });
    const params = Object.fromEntries(Object.entries(serializePersonaFilter(state)).filter(([, v]) => v !== null)) as Record<string, string>;
    expect(parsePersonaFilter(convertToParamMap(params))).toEqual(state);
    expect(Object.values(serializePersonaFilter(DEFAULT_PERSONA_FILTER)).every((v) => v === null)).toBe(true);
    expect(isPersonaFilterActive(DEFAULT_PERSONA_FILTER)).toBe(false);
    expect(isPersonaFilterActive(state)).toBe(true);
  });

  it('ignores junk in the URL', () => {
    const parsed = parsePersonaFilter(convertToParamMap({ sort: 'nope', lmin: 'x' }));
    expect(parsed.levelMin).toBeNull();
    expect(parsed.sort).toBe('level');
  });
});
