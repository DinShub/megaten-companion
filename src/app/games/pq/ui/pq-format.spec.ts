import { affinityOf, formatSkillCost, inheritRow } from './pq-format';

describe('PQ format helpers', () => {
  it('names a damage percentage, treating within 10% of normal as neutral', () => {
    expect([-100, 0, 5, 80, 90, 100, 110, 120, 300].map(affinityOf)).toEqual([
      'drain', 'null', 'resist', 'resist', 'neutral', 'neutral', 'neutral', 'weak', 'weak',
    ]);
  });

  it('words the three kinds of cost', () => {
    expect(formatSkillCost({ type: 'sp', value: 8 })).toBe('8 SP');
    expect(formatSkillCost({ type: 'hp', value: 134 })).toBe('134 HP');
    expect(formatSkillCost({ type: 'gauge', value: 3 })).toBe('3 gauge');
    expect(formatSkillCost(null)).toBe('—');
  });

  it('turns an inherit list into the mask row', () => {
    expect(inheritRow(['ice', 'elec'])).toEqual({ ice: true, elec: true });
  });
});
