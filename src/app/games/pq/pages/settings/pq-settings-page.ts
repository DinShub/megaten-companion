import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { BackupService, type ValidBackup } from '../../../../core/backup/backup.service';
import { DriveBackupService } from '../../../../core/backup/drive-backup.service';
import { VariantService } from '../../../../core/variant/variant.service';
import { VariantSwitch } from '../../../../shared/variant-switch/variant-switch';
import { PqCompendiumStore } from '../../compendium/pq-compendium.store';
import type { UnlockGroup } from '../../model';
import { pqGame } from '../../pq.game';
import { PqSettingsStore } from '../../settings/pq-settings.store';

const UNLOCK_GROUPS: readonly { id: UnlockGroup; label: string; blurb: string }[] = [
  { id: 'requests', label: 'Elizabeth’s requests', blurb: 'Turdak, Basilisk, Ouyamatsumi, Warrior Zeus and Zeus. Each one unlocks when you clear a request.' },
  { id: 'dlc', label: 'Downloadable content', blurb: 'Kaguya, Magatsu-Izanagi, Orpheus Telos and Thanatos.' },
];

/**
 * PQ settings: your team (the accent the app wears), your level (a fusion whose
 * result outranks you is refused), the level-cap switch, and the two unlock groups.
 * Native controls only — a light page.
 */
@Component({
  selector: 'app-pq-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VariantSwitch],
  template: `
    <div class="pq-page st">
      <header class="pq-head"><h1>Settings</h1></header>

      <section class="pq-panel">
        <h2>Team</h2>
        <div class="st__row">
          <label><span>Whose side are you on?</span><small class="pq-muted">Sets the colour and which half of the split is bigger. It changes nothing else.</small></label>
          <app-variant-switch [game]="game" />
        </div>
      </section>

      <section class="pq-panel">
        <h2>Fusion</h2>
        <div class="st__row">
          <label for="df-level"><span>Your level</span><small class="pq-muted">A result above your level is flagged, and the route finder won't fuse it.</small></label>
          <input id="df-level" class="pq-input" type="number" min="1" max="99" [value]="settings.protagonistLevel()" (change)="settings.setProtagonistLevel(+$any($event.target).value)" />
        </div>
        <div class="st__row">
          <label for="cap"><span>Enforce level cap</span><small class="pq-muted">Off shows capped fusions as available, for planning ahead.</small></label>
          <input id="cap" type="checkbox" role="switch" [checked]="settings.enforceLevelCap()" (change)="settings.setEnforceLevelCap($any($event.target).checked)" />
        </div>
      </section>

      <section class="pq-panel">
        <h2>Unlock groups</h2>
        <p class="pq-note">A group switched off removes its personas from fusion results and recipes.</p>
        @for (g of groups; track g.id) {
          <div class="st__row">
            <label [attr.for]="'unlock-' + g.id"><span>{{ g.label }}</span><small class="pq-muted">{{ g.blurb }}</small></label>
            <input [id]="'unlock-' + g.id" type="checkbox" role="switch" [checked]="settings.unlockGroups()[g.id]" (change)="settings.setUnlockGroup(g.id, $any($event.target).checked)" />
          </div>
        }
      </section>

      <section class="pq-panel">
        <h2>Data</h2>
        <div class="st__row">
          <label><span>Back up everything</span><small class="pq-muted">One file with your compendiums and settings for every game.</small></label>
          <button type="button" class="pq-btn" (click)="backup.download()"><i class="pi pi-download" aria-hidden="true"></i> Back up</button>
        </div>
        <div class="st__row">
          <label for="restore-file"><span>Restore from backup</span><small class="pq-muted">Replaces the data in the backup — every game it covers. The app reloads afterwards.</small></label>
          <label class="pq-btn"><i class="pi pi-upload" aria-hidden="true"></i> Restore…<input id="restore-file" type="file" accept="application/json,.json" hidden (change)="pickBackup($event)" /></label>
        </div>
        <div class="st__row">
          <label><span>Google Drive</span><small class="pq-muted">{{ drive.status() }}</small></label>
          <span class="pq-actions">
            <button type="button" class="pq-btn" [disabled]="drive.busy()" (click)="drive.save()"><i class="pi pi-cloud-upload" aria-hidden="true"></i> Save to Drive</button>
            <button type="button" class="pq-btn" [disabled]="drive.busy()" (click)="loadFromDrive()"><i class="pi pi-cloud-download" aria-hidden="true"></i> Load from Drive</button>
          </span>
        </div>
        @if (drive.error(); as err) { <p class="pq-note" role="alert">{{ err }}</p> }
        @if (restoring(); as r) {
          <div class="pq-info st__restore">
            <p>Backup from {{ savedWhen(r.savedAt) }}:</p>
            <ul>
              @for (item of r.items; track item.label) {
                <li>{{ item.label }}@if (item.detail) { — {{ item.detail }} }</li>
              }
            </ul>
            <p>This replaces what you have now for each item above.</p>
            <span class="pq-actions">
              <button type="button" class="pq-btn" (click)="restore(r)">Restore and reload</button>
              <button type="button" class="pq-btn" (click)="restoring.set(null)">Cancel</button>
            </span>
          </div>
        }
        @if (backupError(); as err) { <p class="pq-note" role="alert">{{ err }}</p> }
        <div class="st__row">
          <label><span>Reset PQ data</span><small class="pq-muted">Restores default PQ settings and empties the PQ compendium. Other games are untouched. Can't be undone, so export first.</small></label>
          @if (confirming()) {
            <span class="pq-actions">
              <button type="button" class="pq-btn" (click)="reset()">Confirm reset</button>
              <button type="button" class="pq-btn" (click)="confirming.set(false)">Cancel</button>
            </span>
          } @else {
            <button type="button" class="pq-btn" (click)="confirming.set(true)">Reset…</button>
          }
        </div>
      </section>
    </div>
  `,
  styles: `
    .st { max-width: 44rem; }
    .st__row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.6rem 0;
      border-top: 1px solid var(--p-content-border-color, rgba(127,127,127,0.12)); &:first-of-type { border-top: 0; }
      label:not(.pq-btn) { display: flex; flex-direction: column; gap: 0.15rem; } small { font-size: 0.8rem; }
      input[type='checkbox'] { width: 1.15rem; height: 1.15rem; accent-color: var(--p-primary-color); }
      .pq-btn { flex-shrink: 0; white-space: nowrap; } }
    .st__restore { margin: 0.25rem 0 0.6rem; p { margin: 0.25rem 0; } ul { margin: 0.25rem 0 0.5rem; padding-left: 1.25rem; } }
  `,
})
export class PqSettingsPage {
  protected readonly settings = inject(PqSettingsStore);
  private readonly compendium = inject(PqCompendiumStore);

  private readonly variants = inject(VariantService);
  protected readonly backup = inject(BackupService);
  protected readonly drive = inject(DriveBackupService);

  protected readonly game = pqGame;
  protected readonly groups = UNLOCK_GROUPS;
  protected readonly confirming = signal(false);
  /** A validated backup awaiting the user's confirmation. */
  protected readonly restoring = signal<ValidBackup | null>(null);
  protected readonly backupError = signal<string | null>(null);

  protected reset(): void {
    this.settings.reset();
    this.variants.reset(pqGame);
    this.compendium.clear();
    this.confirming.set(false);
  }

  protected pickBackup(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    void file.text().then((text) => {
      const result = this.backup.parse(text);
      this.restoring.set(result.ok ? result : null);
      this.backupError.set(result.ok ? null : result.error);
    });
  }

  protected loadFromDrive(): void {
    void this.drive.load().then((backup) => {
      this.restoring.set(backup);
      this.backupError.set(null);
    });
  }

  protected restore(backup: ValidBackup): void {
    this.backupError.set(this.backup.restore(backup));
    this.restoring.set(null);
  }

  protected savedWhen(savedAt: string): string {
    const date = new Date(savedAt);
    return savedAt && !Number.isNaN(date.getTime()) ? date.toLocaleString() : 'an unknown date';
  }
}
