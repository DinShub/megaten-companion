import { ChangeDetectionStrategy, Component, HostListener, inject, ViewEncapsulation } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';

import { PqDataService } from './data/pq-data.service';
import { pqGame } from './pq.game';
import { PqDetailStyles } from './ui/pq-detail-styles';
import { isTypingTarget, PqGlobalSearch } from './ui/pq-global-search';

/**
 * Parent of every PQ route. Mirrors the P5R layout's two jobs — kick off
 * the one-time dataset load on first entry, and host the `/`-hotkey global
 * search — plus two more: it carries the shared page styles (`.pq …`) with
 * encapsulation off, so they load once with the game's lazy chunk, and it binds
 * the digit keys to sections.
 */
@Component({
  selector: 'app-pq-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [RouterOutlet, PqGlobalSearch, PqDetailStyles],
  host: { class: 'pq' },
  template: `
    <router-outlet />
    <app-pq-global-search />
    <app-pq-detail-styles />
  `,
  styleUrl: './pq-layout.scss',
})
export class PqLayout {
  private readonly router = inject(Router);

  constructor() {
    inject(PqDataService).load(pqGame);
  }

  /**
   * 1–5 jump to the sections, in the order the shell's nav lists them (it
   * filters its fixed nav by the game's features, which share that order).
   * Ignored while typing or with a modifier held, so it never eats a keystroke
   * meant for a field or the browser.
   */
  @HostListener('document:keydown', ['$event'])
  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    const section = pqGame.features[Number(event.key) - 1];
    if (/^[1-9]$/.test(event.key) && section) {
      event.preventDefault();
      void this.router.navigate(['/', pqGame.id, section]);
    }
  }
}
