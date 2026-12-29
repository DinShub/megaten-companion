import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AffinityGrid } from '../../../../shared/affinity-grid/affinity-grid';
import { GameRouteContext } from '../../../../shared/game-route';
import { LoadState } from '../../../../shared/load-state/load-state';
import { PqDataService } from '../../data/pq-data.service';
import { ARCANA_ORDER, type ArcanaId, LABYRINTH_ORDER, type Shadow } from '../../model';
import { affinityRow, arcanaLabel, PQ_DAMAGE_ELEMENTS } from '../../ui/pq-format';

type SortKey = 'level' | 'name';
type Kind = 'all' | 'shadow' | 'foe';

/**
 * The shadows of the five labyrinths, with the FOEs that walk the map marked.
 * 91 rows, light enough to render without virtualisation.
 */
@Component({
  selector: 'app-shadow-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AffinityGrid, LoadState],
  template: `
    @if (data.ready()) {
      <div class="pq-page">
        <header class="pq-head">
          <h1>Shadows</h1>
          <span class="pq-count">{{ visible().length }} of {{ all().length }} on file</span>
        </header>
        <div class="pq-toolbar">
          <span class="pq-search">
            <i class="pi pi-search" aria-hidden="true"></i>
            <input type="text" placeholder="Search name or drop…" aria-label="Search shadows by name or drop" [value]="query()" (input)="query.set($any($event.target).value)" />
          </span>
          <select class="pq-select" aria-label="Filter by labyrinth" (change)="labyrinth.set($any($event.target).value)">
            <option value="" [selected]="labyrinth() === ''">All labyrinths</option>
            @for (l of labyrinths; track l) {
              <option [value]="l" [selected]="labyrinth() === l">{{ l }}</option>
            }
          </select>
          <select class="pq-select" aria-label="Filter by arcana" (change)="arcana.set($any($event.target).value)">
            <option value="" [selected]="arcana() === ''">All arcana</option>
            @for (a of arcanaOptions(); track a) {
              <option [value]="a" [selected]="arcana() === a">{{ label(a) }}</option>
            }
          </select>
          <div class="pq-seg" role="group" aria-label="Kind">
            <button type="button" [class.is-on]="kind() === 'all'" [attr.aria-pressed]="kind() === 'all'" (click)="kind.set('all')">All</button>
            <button type="button" [class.is-on]="kind() === 'shadow'" [attr.aria-pressed]="kind() === 'shadow'" (click)="kind.set('shadow')">Shadows</button>
            <button type="button" [class.is-on]="kind() === 'foe'" [attr.aria-pressed]="kind() === 'foe'" (click)="kind.set('foe')">FOEs</button>
          </div>
          <div class="pq-seg" role="group" aria-label="Sort">
            <button type="button" [class.is-on]="sort() === 'level'" [attr.aria-pressed]="sort() === 'level'" (click)="sort.set('level')">By level</button>
            <button type="button" [class.is-on]="sort() === 'name'" [attr.aria-pressed]="sort() === 'name'" (click)="sort.set('name')">By name</button>
          </div>
        </div>

        @if (visible().length) {
          <div class="pq-table">
            <div class="pq-row pq-row--head sh-grid" role="row">
              <span>Name</span><span class="pq-num">Lv</span><span class="col-lg">Arcana</span><span class="col-lg">Found in</span><span>Damage it takes</span>
            </div>
            @for (s of visible(); track s.id) {
              <a class="pq-row pq-row--body sh-grid" [routerLink]="nav.link('shadows', s.id)">
                <span class="pq-strong">{{ s.name }}@if (!s.arcana) { <span class="pq-tag sh-foe">FOE</span> }</span>
                <span class="pq-num">{{ s.level }}</span>
                <span class="col-lg pq-muted">{{ s.arcana ? label(s.arcana) : 'None' }}</span>
                <span class="col-lg pq-muted sh-area">{{ s.labyrinth }} {{ s.floors }}</span>
                <span><app-affinity-grid [affinities]="affinityRow(s.damage)" [elements]="elements" /></span>
              </a>
            }
          </div>
        } @else {
          <p class="pq-empty">No shadow matches. Clear the search or change a filter.</p>
        }
      </div>
    } @else {
      <app-load-state [loading]="data.loading()" [error]="data.error()" (retry)="data.retry()" />
    }
  `,
  styles: `
    .sh-grid { grid-template-columns: minmax(9rem, 1fr) 2.5rem 7rem minmax(11rem, 1fr) minmax(16rem, 19rem); min-width: 50rem; min-height: 44px; }
    .sh-area { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sh-foe { margin-left: 0.4rem; font-size: 0.7rem; }
    @media (max-width: 767.98px) { .sh-grid { grid-template-columns: minmax(5.5rem, 1fr) 1.8rem minmax(12.5rem, 15rem); min-width: 0; } .col-lg { display: none; } }
  `,
})
export class ShadowList {
  protected readonly data = inject(PqDataService);
  protected readonly nav = inject(GameRouteContext);

  protected readonly elements = PQ_DAMAGE_ELEMENTS;
  protected readonly affinityRow = affinityRow;
  protected readonly labyrinths = LABYRINTH_ORDER;
  protected readonly labyrinth = signal('');
  protected readonly label = arcanaLabel;
  protected readonly query = signal('');
  protected readonly arcana = signal<ArcanaId | ''>('');
  protected readonly kind = signal<Kind>('all');
  protected readonly sort = signal<SortKey>('level');

  protected readonly all = computed<readonly Shadow[]>(() => this.data.data()?.shadows ?? []);

  protected readonly arcanaOptions = computed(() => {
    const present = new Set(this.all().map((s) => s.arcana));
    return ARCANA_ORDER.filter((a) => present.has(a));
  });

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const labyrinth = this.labyrinth();
    const arcana = this.arcana();
    const kind = this.kind();
    const list = this.all().filter(
      (s) =>
        (!q || s.name.toLowerCase().includes(q) || s.drops.some((d) => d.item.toLowerCase().includes(q))) &&
        (!labyrinth || s.labyrinth === labyrinth) &&
        (!arcana || s.arcana === arcana) &&
        (kind === 'all' || (kind === 'foe') === (s.arcana === null)),
    );
    return [...list].sort((a, b) => (this.sort() === 'level' ? a.level - b.level : 0) || a.name.localeCompare(b.name));
  });
}
