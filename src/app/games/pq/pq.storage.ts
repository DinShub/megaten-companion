import { checkFields, checkFlags, isRecord } from '../../core/backup/shape';
import type { StoredValue } from '../game.model';
import { parseEntries } from './compendium/pq-compendium-io';

/**
 * What PQ persists — the single source of each storage key and schema
 * version, shared by the stores and the whole-app backup. Pure, like P5R's
 * `p5r.storage.ts`.
 */

export const PQ_SETTINGS: StoredValue = {
  key: 'pq-settings',
  version: 1,
  label: 'PQ settings',
  validate: (data) => {
    const bad = checkFields(data, { protagonistLevel: 'number', enforceLevelCap: 'boolean' });
    return bad ?? checkFlags(data as Record<string, unknown>, 'unlockGroups');
  },
};

export const PQ_COMPENDIUM: StoredValue = {
  key: 'pq-compendium',
  version: 1,
  label: 'PQ compendium',
  validate: (data) => {
    const bad = checkFields(data, { id: 'string', name: 'string', createdAt: 'string', updatedAt: 'string' });
    if (bad) return bad;
    const entries = parseEntries((data as Record<string, unknown>)['entries']);
    return typeof entries === 'string' ? entries : null;
  },
  summarize: (data) => {
    const n = isRecord(data) && Array.isArray(data['entries']) ? data['entries'].length : 0;
    return `${n} ${n === 1 ? 'persona' : 'personas'}`;
  },
};

/** The team the player picked: `GameTheme.variants`, stored by the shell's VariantService. */
export const PQ_TEAM: StoredValue = {
  key: 'pq-variant',
  version: 1,
  label: 'PQ team',
  validate: (data) => (data === 'p3' || data === 'p4' ? null : 'the team is neither P3 nor P4'),
  summarize: (data) => (data === 'p4' ? 'P4 team' : 'P3 team'),
};

export const PQ_STORED_DATA: readonly StoredValue[] = [PQ_COMPENDIUM, PQ_SETTINGS, PQ_TEAM];
