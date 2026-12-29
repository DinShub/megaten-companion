import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';

import { GameRouteContext } from '../../../../shared/game-route';
import { LoadState } from '../../../../shared/load-state/load-state';
import { PqDataService } from '../../data/pq-data.service';
import type { Skill } from '../../model';
import { arcanaLabel, formatSkillCost, SKILL_ELEMENT_LABEL } from '../../ui/pq-format';

/**
 * Skill detail: the numbers, how many personas can take it, its skill
 * cards, every persona that learns it, and the shadows that use it.
 */
@Component({
  selector: 'app-pq-skill-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LoadState],
  template: `
    @if (data.ready()) {
      @if (skill(); as s) {
        <article class="pq-page">
          <a class="pq-back" [routerLink]="nav.link('skills')"><i class="pi pi-arrow-left" aria-hidden="true"></i> All skills</a>
          <header class="pq-detail-head">
            <div>
              <h1><span class="el-dot" [attr.data-el]="s.element" aria-hidden="true"></span> {{ s.name }}</h1>
              <div class="pq-tags">
                <span class="pq-tag">{{ elementLabel[s.element] }}</span>
                <span class="pq-tag">{{ cost(s) }}</span>
                <span class="pq-tag">{{ s.target }}</span>
              </div>
            </div>
          </header>

          <div class="pq-cols">
            <section class="pq-panel">
              <h2>Effect</h2>
              <p>{{ s.description || '—' }}</p>
              @for (c of cardPersonas(); track c.id) {
                <p class="pq-line"><i class="pi pi-clone" aria-hidden="true"></i> Skill card from <a [routerLink]="nav.link('personas', c.id)">{{ c.name }}</a></p>
              }
            </section>
            <section class="pq-panel">
              <h2>Inheritance</h2>
              @if (s.unique) {
                <p><i class="pi pi-lock" aria-hidden="true"></i> Unique, so it never passes on in a fusion.</p>
              } @else if (takers() === total()) {
                <p>Any persona can inherit it.</p>
              } @else {
                <p>{{ takers() }} of {{ total() }} personas can inherit it. <a [routerLink]="nav.link('personas')" [queryParams]="{ takes: s.element }">See them</a></p>
              }
            </section>
          </div>

          <section class="pq-panel">
            <h2>Learned by</h2>
            @if (learners().length) {
              <ul class="pq-list">
                @for (l of learners(); track l.key) {
                  <li>
                    <a [routerLink]="nav.link(l.route, l.id)">{{ l.name }} <small class="pq-muted">{{ l.meta }}</small></a>
                    <span class="pq-side" [class.is-accent]="l.innate">{{ l.when }}</span>
                  </li>
                }
              </ul>
            } @else {
              <p class="pq-muted">No persona learns it by itself.</p>
            }
          </section>

          @if (enemyUsers().length) {
            <section class="pq-panel">
              <h2>Used by shadows</h2>
              <div class="pq-pills">
                @for (d of enemyUsers(); track d.id) {
                  <a class="pq-pill" [routerLink]="nav.link('shadows', d.id)">{{ d.name }}</a>
                }
              </div>
            </section>
          }
        </article>
      } @else {
        <div class="pq-missing">
          <p>There is no skill with id “{{ id() }}” on file.</p>
          <a class="pq-btn" [routerLink]="nav.link('skills')">Back to skills</a>
        </div>
      }
    } @else {
      <app-load-state [loading]="data.loading()" [error]="data.error()" (retry)="data.retry()" />
    }
  `,
  styles: `h1 { display: flex; align-items: center; gap: 0.5rem; } .el-dot { width: 0.85rem; height: 0.85rem; }`,
})
export class PqSkillDetail {
  protected readonly data = inject(PqDataService);
  protected readonly nav = inject(GameRouteContext);
  private readonly route = inject(ActivatedRoute);

  protected readonly elementLabel = SKILL_ELEMENT_LABEL;

  protected readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });

  protected readonly skill = computed<Skill | undefined>(() => this.data.skillsById().get(this.id()));

  protected readonly learners = computed(() =>
    (this.data.skillLearners().get(this.id()) ?? []).map((l) => {
      const d = this.data.personasById().get(l.id);
      return {
        key: `d:${l.id}`,
        route: 'personas',
        id: l.id,
        name: d?.name ?? l.id,
        meta: d ? `${arcanaLabel(d.arcana)} ${d.level}` : '',
        innate: l.innate,
        when: l.innate ? 'Innate' : `Lv ${l.level}`,
      };
    }),
  );

  protected readonly enemyUsers = computed(() =>
    (this.data.shadowSkillUsers().get(this.id()) ?? []).map((id) => ({ id, name: this.data.shadowsById().get(id)?.name ?? id })),
  );

  protected readonly total = computed(() => this.data.data()?.personas.length ?? 0);

  /** How many personas may take this skill's element. */
  protected readonly takers = computed(() => {
    const s = this.skill();
    return s ? (this.data.data()?.personas ?? []).filter((p) => p.inherits.includes(s.element)).length : 0;
  });

  protected readonly cardPersonas = computed(() =>
    (this.skill()?.cardPersonaIds ?? []).map((id) => ({ id, name: this.data.personasById().get(id)?.name ?? id })),
  );

  protected cost(s: Skill): string {
    return formatSkillCost(s.cost);
  }
}
