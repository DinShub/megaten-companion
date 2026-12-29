import type { GameDefinition } from '../game.model';
import { PQ_ROUTES } from './pq.routes';
import { PQ_STORED_DATA } from './pq.storage';

/** Committed static datasets, served from `public/data/pq/`. */
const DATA_ROOT = 'data/pq';

/**
 * Dataset name → asset path. Keys match `meta.json`'s `datasets` map so the data
 * service can cache-bust each one on the pinned upstream SHA. Relative paths, so
 * a base-href subpath deploy resolves.
 */
export const PQ_MANIFEST = {
  meta: `${DATA_ROOT}/meta.json`,
  personas: `${DATA_ROOT}/personas.json`,
  skills: `${DATA_ROOT}/skills.json`,
  shadows: `${DATA_ROOT}/shadows.json`,
  'fusion-chart': `${DATA_ROOT}/fusion-chart.json`,
  'special-recipes': `${DATA_ROOT}/special-recipes.json`,
} as const;

export const pqGame: GameDefinition = {
  id: 'pq',
  title: 'Persona Q',
  shortTitle: 'PQ',
  features: ['fusion', 'compendium', 'personas', 'shadows', 'skills'],
  // The crossover: a Persona 3 campaign and a Persona 4 one, so the accent is the
  // player's to pick. The skin splits the screen between the two teams' colours.
  theme: {
    primary: 'p3-blue',
    skin: 'two-teams',
    variants: {
      label: 'Your team',
      options: [
        { id: 'p3', label: 'P3 team', primary: 'p3-blue' },
        { id: 'p4', label: 'P4 team', primary: 'p4-gold' },
      ],
    },
  },
  dataManifest: PQ_MANIFEST,
  routes: PQ_ROUTES,
  storedData: PQ_STORED_DATA,
};
