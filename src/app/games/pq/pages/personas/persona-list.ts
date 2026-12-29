import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ChipMultiselect, type ChipOption } from '../../../../shared/filters/chip-multiselect';
import { RangeControl } from '../../../../shared/filters/range-control';
import { GameRouteContext } from '../../../../shared/game-route';
import { InheritMask } from '../../../../shared/inherit-mask/inherit-mask';
import { LoadState } from '../../../../shared/load-state/load-state';
import { createUrlState } from '../../../../shared/url-query';
import { VirtualList } from '../../../../shared/virtual-list/virtual-list';
import { PqCompendiumStore } from '../../compendium/pq-compendium.store';
import { PqDataService } from '../../data/pq-data.service';
import type { Persona } from '../../model';
import { ARCANA_ORDER, INHERIT_TYPE_ORDER, UNLOCK_GROUPS } from '../../model/ids';
import {
  INHERIT_TYPE_LABEL,
  KIND_LABEL,
  arcanaLabel,
  inheritRow,
  PQ_INHERIT_ELEMENTS,
  UNLOCK_LABEL,
} from '../../ui/pq-format';
import {
  DEFAULT_PERSONA_FILTER,
  type PersonaFilter,
  type PersonaSortKey,
  filterPersonas,
  isPersonaFilterActive,
  parsePersonaFilter,
  serializePersonaFilter,
  sortPersonas,
} from './persona-filter';

/**
 * Persona list — all 190 personas, virtual-scrolled, with filters (arcana,
 * how it's obtained, element, level, what it can take, owned) and sort mirrored in
 * the URL so a filtered view restores on reload.
 */
@Component({
  selector: 'app-persona-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, InheritMask, ChipMultiselect, RangeControl, LoadState, VirtualList],
  template: `
    @if (data.ready()) {
      <div class="pq-page list-page">
        <header class="pq-head">
          <h1>Personas</h1>
          <span class="pq-count">{{ visible().length }} of {{ personas().length }} on file</span>
        </header>

        <div class="pq-toolbar">
          <span class="pq-search">
            <i class="pi pi-search" aria-hidden="true"></i>
            <input type="text" placeholder="Search name or arcana…" aria-label="Search personas by name or arcana" [value]="filter().search" (input)="patch({ search: $any($event.target).value })" />
          </span>
          <button class="pq-btn" type="button" [class.is-on]="showFilters()" (click)="showFilters.set(!showFilters())">
            <i class="pi pi-filter" aria-hidden="true"></i><span>Filters</span>
          </button>
          <button class="pq-btn" type="button" [class.is-on]="filter().owned" [attr.aria-pressed]="filter().owned" (click)="patch({ owned: !filter().owned })">
            <i class="pi" [class.pi-check-circle]="filter().owned" [class.pi-book]="!filter().owned" aria-hidden="true"></i><span>In compendium</span>
          </button>
          @if (active()) {
            <button class="pq-btn" type="button" (click)="clear()"><i class="pi pi-times" aria-hidden="true"></i><span>Clear</span></button>
          }
        </div>

        @if (showFilters()) {
          <div class="pq-filters">
            <div><span class="pq-filters__label">Arcana</span>
              <app-chip-multiselect label="Arcana" [options]="arcanaOptions" [selected]="filter().arcana" (toggle)="toggle('arcana', $event)" /></div>
            <div><span class="pq-filters__label">Obtained by</span>
              <app-chip-multiselect label="Obtained by" [options]="availabilityOptions" [selected]="filter().availability" (toggle)="toggle('availability', $event)" /></div>
            <div><span class="pq-filters__label">Element</span>
              <app-chip-multiselect label="Element" [options]="inheritOptions" [selected]="filter().inherits" (toggle)="toggle('inherits', $event)" /></div>
            <div><span class="pq-filters__label">Level</span>
              <app-range-control label="Level" [min]="1" [max]="99" [lo]="filter().levelMin" [hi]="filter().levelMax" (loChange)="patch({ levelMin: $event })" (hiChange)="patch({ levelMax: $event })" /></div>
            <div><span class="pq-filters__label">Can take</span>
              <app-chip-multiselect label="Can take" [options]="takesOptions" [selected]="filter().takes" (toggle)="toggle('takes', $event)" /></div>
          </div>
        }

        <div class="pq-table list-page__body">
          <div class="list-page__table">
            <div class="pq-row pq-row--head personas-grid" role="row">
              <button [class.is-sort]="filter().sort === 'name'" (click)="setSort('name')">Name{{ caret('name') }}</button>
              <button class="col-arcana" [class.is-sort]="filter().sort === 'arcana'" (click)="setSort('arcana')">Arcana{{ caret('arcana') }}</button>
              <button class="pq-num" [class.is-sort]="filter().sort === 'level'" (click)="setSort('level')">Lv{{ caret('level') }}</button>
              <span class="col-md">Obtained</span>
              <button class="pq-num" title="Sort by HP it adds" [class.is-sort]="filter().sort === 'hp'" (click)="setSort('hp')">HP{{ caret('hp') }}</button>
              <button class="pq-num" title="Sort by SP it adds" [class.is-sort]="filter().sort === 'sp'" (click)="setSort('sp')">SP{{ caret('sp') }}</button>
              <span class="col-lg">Can inherit</span>
            </div>
            <app-virtual-list class="list-page__scroll" [items]="visible()" [itemSize]="44" [row]="rowTpl" [trackBy]="trackId" />
          </div>
          <ng-template #rowTpl let-d>
            <a class="pq-row pq-row--body personas-grid" [routerLink]="nav.link('personas', d.id)">
              <span class="pq-strong">
                @if (owned().has(d.id)) { <i class="pi pi-check-circle pq-owned" aria-label="In your compendium"></i> }
                {{ d.name }}
                <small class="pq-muted m-arcana">{{ arcanaLabel(d.arcana) }}</small>
              </span>
              <span class="pq-muted col-arcana">{{ arcanaLabel(d.arcana) }}</span>
              <span class="pq-num">{{ d.level }}</span>
              <span class="col-md pq-muted">{{ kindLabel(d) }}</span>
              <span class="pq-num">+{{ d.hp }}</span>
              <span class="pq-num">+{{ d.sp }}</span>
              <span class="col-lg"><app-inherit-mask [allowed]="inheritRow(d.inherits)" [elements]="inheritElements" /></span>
            </a>
          </ng-template>
          @if (visible().length === 0) {
            <p class="pq-empty">No personas match these filters. <button type="button" class="pq-linkbtn" (click)="clear()">Clear filters</button></p>
          }
        </div>
      </div>
    } @else {
      <app-load-state [loading]="data.loading()" [error]="data.error()" (retry)="data.retry()" />
    }
  `,
  styles: `
    .personas-grid { grid-template-columns: minmax(8rem, 1.6fr) 6rem 3rem 9rem 3.5rem 3.5rem minmax(19rem, 22rem); min-width: 58rem; }
    .m-arcana { display: none; }
    @media (max-width: 767.98px) {
      // Arcana folds under the name so the row fits a phone without sideways scrolling.
      .personas-grid { grid-template-columns: minmax(8rem, 1fr) 2.5rem 3rem 3rem; min-width: 0; }
      .col-md, .col-lg, .col-arcana { display: none; }
      .m-arcana { display: block; font-size: 0.72rem; font-weight: 400; line-height: 1.1; }
    }
  `,
})
export class PersonaList {
  protected readonly data = inject(PqDataService);
  protected readonly nav = inject(GameRouteContext);
  private readonly compendium = inject(PqCompendiumStore);

  protected readonly filter = createUrlState<PersonaFilter>({ parse: parsePersonaFilter, serialize: serializePersonaFilter });
  protected readonly showFilters = signal(false);

  protected readonly inheritElements = PQ_INHERIT_ELEMENTS;
  protected readonly inheritRow = inheritRow;
  protected readonly takesOptions: readonly ChipOption[] = PQ_INHERIT_ELEMENTS.map((e) => ({ value: e.id, label: e.label }));
  protected readonly arcanaLabel = arcanaLabel;

  protected readonly arcanaOptions: readonly ChipOption[] = ARCANA_ORDER.map((a) => ({ value: a, label: arcanaLabel(a) }));
  protected readonly inheritOptions: readonly ChipOption[] = INHERIT_TYPE_ORDER.map((c) => ({ value: c, label: INHERIT_TYPE_LABEL[c] }));
  protected readonly availabilityOptions: readonly ChipOption[] = [
    ...(Object.keys(KIND_LABEL) as (keyof typeof KIND_LABEL)[]).map((k) => ({ value: k, label: KIND_LABEL[k] })),
    ...UNLOCK_GROUPS.map((g) => ({ value: g, label: UNLOCK_LABEL[g] })),
  ];

  protected readonly owned = computed(() => new Set(this.compendium.entryMap().keys()));
  protected readonly personas = computed<readonly Persona[]>(() => this.data.data()?.personas ?? []);
  protected readonly visible = computed(() => sortPersonas(filterPersonas(this.personas(), this.filter(), this.owned()), this.filter()));
  protected readonly active = computed(() => isPersonaFilterActive(this.filter()));
  protected readonly trackId = (d: Persona): string => d.id;

  protected kindLabel(d: Persona): string {
    return d.unlock ? `${KIND_LABEL[d.kind]} · gated` : KIND_LABEL[d.kind];
  }

  protected caret(key: PersonaSortKey): string {
    if (this.filter().sort !== key) return '';
    return this.filter().dir === 'asc' ? ' ▲' : ' ▼';
  }

  protected patch(partial: Partial<PersonaFilter>): void {
    this.filter.update((f) => ({ ...f, ...partial }));
  }

  protected toggle(key: 'arcana' | 'availability' | 'inherits' | 'takes', value: string): void {
    this.filter.update((f) => {
      const current = f[key];
      return { ...f, [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] };
    });
  }

  protected setSort(key: PersonaSortKey): void {
    this.filter.update((f) => (f.sort === key ? { ...f, dir: f.dir === 'asc' ? 'desc' : 'asc' } : { ...f, sort: key, dir: 'asc' }));
  }

  protected clear(): void {
    this.filter.set({ ...DEFAULT_PERSONA_FILTER });
  }
}
