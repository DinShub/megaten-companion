import type { Routes } from '@angular/router';

/**
 * PQ feature routes, mounted by the app under `/pq/*`. Every destination
 * lazy-loads, keeping the game out of the initial bundle. Everything nests under
 * {@link PqLayout}, which triggers the one-time data load, hosts the global
 * search and carries the shared page styles. Its path is empty, so URLs stay
 * `/pq/<feature>`.
 */
const sectionLayout = () =>
  import('../../shared/section-layout/section-layout').then((m) => m.SectionLayout);

const featureRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'personas' },

  {
    path: 'fusion',
    loadComponent: sectionLayout,
    data: {
      sections: [
        { label: 'Calculator', path: 'calculator' },
        { label: 'Route finder', path: 'route' },
        { label: 'Fusion chart', path: 'chart' },
        { label: 'Special fusions', path: 'specials' },
      ],
    },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'calculator' },
      { path: 'calculator', loadComponent: () => import('./pages/fusion/pq-fusion-calculator').then((m) => m.PqFusionCalculator) },
      { path: 'route', loadComponent: () => import('./pages/fusion/pq-route-finder').then((m) => m.PqRouteFinder) },
      { path: 'chart', loadComponent: () => import('./pages/fusion/pq-fusion-chart').then((m) => m.PqFusionChart) },
      { path: 'specials', loadComponent: () => import('./pages/fusion/pq-specials').then((m) => m.PqSpecials) },
    ],
  },

  { path: 'compendium', loadComponent: () => import('./pages/compendium/pq-compendium-page').then((m) => m.PqCompendiumPage) },

  {
    path: 'personas',
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/personas/persona-list').then((m) => m.PersonaList) },
      { path: ':id', loadComponent: () => import('./pages/personas/persona-detail').then((m) => m.PersonaDetail) },
    ],
  },

  {
    path: 'shadows',
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/shadows/shadow-list').then((m) => m.ShadowList) },
      { path: ':id', loadComponent: () => import('./pages/shadows/shadow-detail').then((m) => m.ShadowDetail) },
    ],
  },

  {
    path: 'skills',
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/skills/pq-skill-list').then((m) => m.PqSkillList) },
      { path: ':id', loadComponent: () => import('./pages/skills/pq-skill-detail').then((m) => m.PqSkillDetail) },
    ],
  },

  { path: 'settings', loadComponent: () => import('./pages/settings/pq-settings-page').then((m) => m.PqSettingsPage) },
  { path: 'about', loadComponent: () => import('./pages/about/pq-about-page').then((m) => m.PqAboutPage) },

  { path: '**', redirectTo: 'personas' },
];

export const PQ_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pq-layout').then((m) => m.PqLayout),
    children: featureRoutes,
  },
];
