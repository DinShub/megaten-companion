import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';

import { AffinityGrid } from '../../../../shared/affinity-grid/affinity-grid';
import { GameRouteContext } from '../../../../shared/game-route';
import { LoadState } from '../../../../shared/load-state/load-state';
import { PqDataService } from '../../data/pq-data.service';
import type { ElementId, Shadow } from '../../model';
import { affinityRow, arcanaLabel, formatNumber, PQ_AILMENTS, PQ_DAMAGE_ELEMENTS, STAT_COLUMNS } from '../../ui/pq-format';

/** Shadow detail: where it appears, what hurts it, stats, skills and drops. */
@Component({
  selector: 'app-shadow-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, AffinityGrid, LoadState],
  template: `
    @if (data.ready()) {
      @if (shadow(); as s) {
        <article class="pq-page">
          <a class="pq-back" [routerLink]="nav.link('shadows')"><i class="pi pi-arrow-left" aria-hidden="true"></i> All shadows</a>
          <header class="pq-detail-head">
            <div>
              <h1>{{ s.name }}</h1>
              <div class="pq-tags">
                @if (s.arcana) { <span class="pq-tag">{{ label(s.arcana) }}</span> } @else { <span class="pq-tag pq-tag--accent">FOE</span> }
                <span class="pq-tag">Lv {{ s.level }}</span>
              </div>
              <p class="pq-line"><i class="pi pi-map-marker" aria-hidden="true"></i> {{ s.labyrinth }}, floor {{ s.floors }}</p>
            </div>
          </header>

          <div class="pq-cols">
            <section class="pq-panel">
              <h2>Damage it takes</h2>
              <app-affinity-grid [affinities]="affinityRow(s.damage)" [elements]="elements" />
              <ul class="sd__pct">
                @for (d of damage(); track d.label) { <li [class.is-high]="d.percent > 110"><span>{{ d.label }}</span><strong>{{ d.percent }}%</strong></li> }
              </ul>
              <h2>Ailments and binds</h2>
              <ul class="sd__pct">
                @for (a of ailments(); track a.label) { <li [class.is-high]="a.percent > 110"><span>{{ a.label }}</span><strong>{{ a.percent === 0 ? 'Immune' : a.percent + '%' }}</strong></li> }
              </ul>
              <p class="pq-note">100% is normal. Higher means it hurts, or lands, more.</p>
            </section>
            <section class="pq-panel">
              <h2>Stats</h2>
              <div class="pq-statcells">
                <div><small>HP</small><strong>{{ num(s.hp) }}</strong></div>
                @for (c of statCols; track c.key) {
                  <div><small>{{ c.abbrev }}</small><strong>{{ s.stats[c.key] }}</strong></div>
                }
              </div>
              <p class="pq-line">{{ num(s.exp) }} EXP</p>
            </section>
          </div>

          <div class="pq-cols">
            <section class="pq-panel">
              <h2>Skills</h2>
              @if (skills().length) {
                <ul class="pq-list">
                  @for (k of skills(); track k.id) {
                    <li><a [routerLink]="nav.link('skills', k.id)"><span class="el-dot" [attr.data-el]="k.element" aria-hidden="true"></span>{{ k.name }}</a></li>
                  }
                </ul>
              } @else {
                <p class="pq-empty">No skills on file.</p>
              }
            </section>
            <section class="pq-panel">
              <h2>Drops</h2>
              @if (s.drops.length) {
                <ul class="pq-list">
                  @for (d of s.drops; track d.item) {
                    <li><span>{{ d.item }}</span><span class="pq-side">{{ d.conditional ? 'Special condition' : d.chance + '%' }}</span></li>
                  }
                </ul>
                @if (hasConditional()) { <p class="pq-note">A special-condition item only drops if you finish the shadow in a certain way. The data doesn't say which.</p> }
              } @else {
                <p class="pq-empty">Drops nothing.</p>
              }
            </section>
          </div>
        </article>
      } @else {
        <div class="pq-missing">
          <p>There is no shadow with id “{{ id() }}” on file.</p>
          <a class="pq-btn" [routerLink]="nav.link('shadows')">Back to shadows</a>
        </div>
      }
    } @else {
      <app-load-state [loading]="data.loading()" [error]="data.error()" (retry)="data.retry()" />
    }
  `,
  styles: `
    .sd__pct { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); gap: 0.25rem 1rem; margin: 0.6rem 0 0; padding: 0; list-style: none; font-size: 0.88rem;
      li { display: flex; justify-content: space-between; gap: 0.5rem; } strong { font-weight: 500; font-variant-numeric: tabular-nums; } .is-high strong { font-weight: 700; color: var(--p-primary-color); } }
  `,
})
export class ShadowDetail {
  protected readonly data = inject(PqDataService);
  protected readonly nav = inject(GameRouteContext);
  private readonly route = inject(ActivatedRoute);

  protected readonly statCols = STAT_COLUMNS;
  protected readonly elements = PQ_DAMAGE_ELEMENTS;
  protected readonly affinityRow = affinityRow;
  protected readonly label = arcanaLabel;
  protected readonly num = formatNumber;

  protected readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });

  protected readonly shadow = computed<Shadow | undefined>(() => this.data.shadowsById().get(this.id()));

  protected readonly damage = computed(() => {
    const s = this.shadow();
    return s ? PQ_DAMAGE_ELEMENTS.map((e) => ({ label: e.label, percent: s.damage[e.id as ElementId] })) : [];
  });
  protected readonly ailments = computed(() => {
    const s = this.shadow();
    return s ? PQ_AILMENTS.map((a) => ({ label: a.label, percent: s.ailments[a.id] })) : [];
  });
  protected readonly hasConditional = computed(() => this.shadow()?.drops.some((d) => d.conditional) ?? false);

  protected readonly skills = computed(() =>
    (this.shadow()?.skillIds ?? []).map((id) => {
      const s = this.data.skillsById().get(id);
      return { id, name: s?.name ?? id, element: s?.element ?? 'passive' };
    }),
  );
}
