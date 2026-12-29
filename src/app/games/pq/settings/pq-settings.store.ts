import { computed, inject, Injectable, signal } from '@angular/core';

import type { StorageSchema } from '../../../core/storage/storage-envelope';
import { StorageService } from '../../../core/storage/storage.service';
import type { UnlockGroup } from '../model/ids';
import { PQ_SETTINGS } from '../pq.storage';

/**
 * PQ game settings. Game-scoped,
 * persisted under their own key so they never collide with P5R's.
 */
export interface PqSettings {
  /** The protagonist's level — a fusion whose result is above it is refused. 1–99. */
  readonly protagonistLevel: number;
  /** When false, level-capped fusions are shown as available (theoretical). */
  readonly enforceLevelCap: boolean;
  /** Upstream's two unlock categories, defaulted as upstream ships them: requests on, DLC off. */
  readonly unlockGroups: Readonly<Record<UnlockGroup, boolean>>;
}

export const DEFAULT_PQ_SETTINGS: PqSettings = {
  protagonistLevel: 1,
  enforceLevelCap: true,
  unlockGroups: { requests: true, dlc: false },
};

const SCHEMA: StorageSchema<PqSettings> = { key: PQ_SETTINGS.key, currentVersion: PQ_SETTINGS.version, migrations: {} };

const MIN_LEVEL = 1;
const MAX_LEVEL = 99;

@Injectable({ providedIn: 'root' })
export class PqSettingsStore {
  private readonly storage = inject(StorageService);
  private readonly state = signal<PqSettings>(this.load());

  readonly settings = this.state.asReadonly();
  readonly protagonistLevel = computed(() => this.state().protagonistLevel);
  readonly enforceLevelCap = computed(() => this.state().enforceLevelCap);
  readonly unlockGroups = computed(() => this.state().unlockGroups);

  setProtagonistLevel(level: number): void {
    const clamped = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.floor(level) || MIN_LEVEL));
    this.patch({ protagonistLevel: clamped });
  }

  setEnforceLevelCap(enforce: boolean): void {
    this.patch({ enforceLevelCap: enforce });
  }

  setUnlockGroup(group: UnlockGroup, enabled: boolean): void {
    this.patch({ unlockGroups: { ...this.state().unlockGroups, [group]: enabled } });
  }

  reset(): void {
    this.storage.remove(SCHEMA.key);
    this.state.set(DEFAULT_PQ_SETTINGS);
  }

  private patch(partial: Partial<PqSettings>): void {
    this.state.update((s) => ({ ...s, ...partial }));
    this.storage.write(SCHEMA, this.state());
  }

  private load(): PqSettings {
    const read = this.storage.read(SCHEMA);
    if (read.status !== 'ok') return DEFAULT_PQ_SETTINGS;
    return {
      ...DEFAULT_PQ_SETTINGS,
      ...read.data,
      unlockGroups: { ...DEFAULT_PQ_SETTINGS.unlockGroups, ...read.data.unlockGroups },
    };
  }
}
