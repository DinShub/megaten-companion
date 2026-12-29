import { TestBed } from '@angular/core/testing';

import { getGame } from '../../games/game.registry';
import { resolveTheme } from '../../theme/active-theme';
import type { StorageBackend } from '../storage/storage-envelope';
import { STORAGE_BACKEND, StorageService } from '../storage/storage.service';
import { VariantService } from './variant.service';

const pq = getGame('pq')!;
const p5r = getGame('p5r')!;

function boot(store: Map<string, string>) {
  const backend: StorageBackend = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, v),
    removeItem: (k) => void store.delete(k),
  };
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [{ provide: STORAGE_BACKEND, useValue: backend }] });
  return { variants: TestBed.inject(VariantService), storage: TestBed.inject(StorageService) };
}

describe('VariantService', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('starts on the first variant, and remembers a choice across a reload', () => {
    const store = new Map<string, string>();
    const first = boot(store);
    expect(first.variants.themeFor(pq)).toMatchObject({ variant: 'p3', primary: 'p3-blue', skin: 'two-teams' });
    first.variants.choose(pq, 'p4');
    expect(first.variants.themeFor(pq)).toMatchObject({ variant: 'p4', primary: 'p4-gold' });
    first.storage.flushWrites();

    const second = boot(store);
    expect(second.variants.themeFor(pq).variant).toBe('p4');
    second.variants.reset(pq);
    expect(second.variants.themeFor(pq).variant).toBe('p3');
    expect(store.size).toBe(0);
  });

  it('stores the choice under a key the game backs up, with a payload it accepts', () => {
    const store = new Map<string, string>();
    const { variants, storage } = boot(store);
    variants.choose(pq, 'p4');
    storage.flushWrites();
    const [key, raw] = [...store.entries()][0];
    const stored = pq.storedData.find((s) => key.endsWith(`:${s.key}`))!;
    expect(stored.validate((JSON.parse(raw) as { data: unknown }).data)).toBeNull();
    expect(stored.validate('p5')).not.toBeNull();
  });

  it('leaves a game without variants alone, and ignores an unknown choice', () => {
    expect(resolveTheme(p5r, 'p4')).toBe(p5r.theme);
    expect(resolveTheme(pq, 'nope').variant).toBe('p3');
  });
});
