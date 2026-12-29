import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { of } from 'rxjs';

import type { StorageBackend } from '../../../../core/storage/storage-envelope';
import { STORAGE_BACKEND } from '../../../../core/storage/storage.service';
import type { LoadedPqData } from '../../data/game-data';
import { PqDataService } from '../../data/pq-data.service';
import type { FusionChart, Persona, Shadow, Skill, SpecialRecipe } from '../../model';
import { PqCompendiumStore } from '../../compendium/pq-compendium.store';
import { PersonaDetail } from './persona-detail';

/**
 * Integration smoke for the persona page: mounts the real component, real fusion
 * store and real engine over the committed datasets (only the HTTP-backed data
 * service is stubbed), so the obtain and fuses-into sections are checked
 * against real recipes.
 */
const repoRoot = fileURLToPath(import.meta.url).replace(/[\\/]src[\\/].*$/, '');
const load = <T>(name: string): T => JSON.parse(readFileSync(`${repoRoot}/public/data/pq/${name}.json`, 'utf8')) as T;

const DATA = {
  personas: load<Persona[]>('personas'),
  skills: load<Skill[]>('skills'),
  shadows: load<Shadow[]>('shadows'),
  fusionChart: load<FusionChart>('fusion-chart'),
  specialRecipes: load<SpecialRecipe[]>('special-recipes'),
  meta: { game: 'pq', upstream: { repo: 'r', sha: 's', licence: 'l' }, importedAt: 'd', datasets: {}, notes: [] },
} as LoadedPqData;

class MemoryBackend implements StorageBackend {
  private readonly m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

function stubService(): PqDataService {
  const data = signal(DATA);
  return {
    ready: signal(true),
    loading: signal(false),
    error: signal<string | null>(null),
    data,
    personasById: computed(() => new Map(DATA.personas.map((d) => [d.id, d] as const))),
    skillsById: computed(() => new Map(DATA.skills.map((s) => [s.id, s] as const))),
    shadowsById: computed(() => new Map(DATA.shadows.map((s) => [s.id, s] as const))),
    retry: () => {},
  } as unknown as PqDataService;
}

function mount(id: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: STORAGE_BACKEND, useValue: new MemoryBackend() },
      { provide: PqDataService, useValue: stubService() },
      {
        provide: ActivatedRoute,
        useValue: { paramMap: of(convertToParamMap({ id })), snapshot: { paramMap: convertToParamMap({ id }), queryParamMap: convertToParamMap({}) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(PersonaDetail);
  fixture.detectChanges();
  return fixture;
}

const text = (f: { nativeElement: HTMLElement }) => f.nativeElement.textContent ?? '';

describe('PersonaDetail (integration)', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('shows what it adds, its skills, inheritance and recipes for King Frost', () => {
    const t = text(mount('king-frost'));
    expect(t).toContain('Emperor');
    expect(t).toContain('+100');
    expect(t).toContain('Can inherit');
    expect(t).toMatch(/\d+ recipes/);
  });

  it('points at triples when no pair makes it', () => {
    expect(text(mount('phoenix'))).toContain('Three-persona recipes');
  });

  it('shows the whole special recipe instead of listing pairs', () => {
    const t = text(mount('norn'));
    expect(t).toContain('Special fusion of all 3 at once');
    expect(t).toContain('Clotho');
    expect(t).toContain('Atropos');
  });

  it('registers into the compendium with the native skill set', () => {
    const f = mount('pixie');
    const button = [...(f.nativeElement as HTMLElement).querySelectorAll('button')].find((b) => b.textContent?.includes('Register'))!;
    button.click();
    f.detectChanges();
    const entry = TestBed.inject(PqCompendiumStore).entryFor('pixie');
    expect(entry).toEqual({ personaId: 'pixie', level: 2, skillIds: ['dia', 'zio'] });
    expect(text(f)).toContain('Registered · Lv 2');
  });

  it('says so for an unknown id', () => {
    expect(text(mount('nobody'))).toContain('There is no persona with id “nobody”');
  });
});
