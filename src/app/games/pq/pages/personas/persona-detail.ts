import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';

import { GameRouteContext } from '../../../../shared/game-route';
import { InheritMask } from '../../../../shared/inherit-mask/inherit-mask';
import { LoadState } from '../../../../shared/load-state/load-state';
import { PqCompendiumStore } from '../../compendium/pq-compendium.store';
import { PqDataService } from '../../data/pq-data.service';
import { nativeSkills, summonCost } from '../../fusion';
import type { Persona } from '../../model';
import {
  arcanaLabel,
  formatAcquisition,
  formatNumber,
  inheritRow,
  KIND_LABEL,
  PQ_INHERIT_ELEMENTS,
  UNLOCK_LABEL,
} from '../../ui/pq-format';
import { PqRecipeTable } from '../../ui/pq-recipe-table';
import { PqFusionStore } from '../fusion/pq-fusion.store';

/**
 * Persona detail: everything a companion needs on one page: the HP and SP it
 * adds, what it can inherit, the learn-set (each skill linked), how to obtain it
 * (its special recipe or every pair), and every fusion it takes part in.
 */
@Component({
  selector: 'app-persona-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, InheritMask, LoadState, PqRecipeTable],
  template: `
    @if (data.ready()) {
      @if (persona(); as d) {
        <article class="pq-page">
          <a class="pq-back" [routerLink]="nav.link('personas')"><i class="pi pi-arrow-left" aria-hidden="true"></i> All personas</a>

          <header class="pq-detail-head">
            <div>
              <h1>{{ d.name }}</h1>
              <div class="pq-tags">
                <span class="pq-tag">{{ arcanaLabel(d.arcana) }}</span>
                <span class="pq-tag">Lv {{ d.level }}</span>
                <span class="pq-tag pq-tag--accent">{{ kindLabel[d.kind] }}</span>
              </div>
              @if (d.unlock) {
                <p class="pq-line"><i class="pi pi-lock" aria-hidden="true"></i> {{ unlockLabel[d.unlock.group] }}: {{ d.unlock.condition }}</p>
              }
            </div>
            <div class="pq-actions">
              @if (registered(); as entry) {
                <span class="pq-btn pq-btn--owned"><i class="pi pi-check-circle" aria-hidden="true"></i> Registered · Lv {{ entry.level }}</span>
                <a class="pq-btn" [routerLink]="nav.link('compendium')" [queryParams]="{ edit: d.id }"><i class="pi pi-pencil" aria-hidden="true"></i> Manage</a>
                <button class="pq-btn" type="button" (click)="compendium.remove(d.id)"><i class="pi pi-times" aria-hidden="true"></i> Unregister</button>
              } @else {
                <button class="pq-btn pq-btn--primary" type="button" (click)="register(d)"><i class="pi pi-plus" aria-hidden="true"></i> Register in compendium</button>
              }
              <a class="pq-btn" [routerLink]="nav.link('fusion', 'route')" [queryParams]="{ target: d.id }"><i class="pi pi-sitemap" aria-hidden="true"></i> Find a route</a>
            </div>
          </header>

          <div class="pq-cols">
            <section class="pq-panel">
              <h2>Adds to its user</h2>
              <div class="pq-statcells">
                <div><small>HP</small><strong>+{{ d.hp }}</strong></div>
                <div><small>SP</small><strong>+{{ d.sp }}</strong></div>
                <div><small>Summon cost</small><strong>¥{{ cost(d) }}</strong></div>
              </div>
              <p class="pq-note">At level {{ d.level }}. Each level after that adds about {{ d.hpGrowth }} HP and {{ d.spGrowth }} SP. The cost is an estimate from the same numbers.</p>
            </section>

            <section class="pq-panel">
              <h2>Can inherit</h2>
              <app-inherit-mask [allowed]="inheritRow(d.inherits)" [elements]="inheritElements" />
              <p class="pq-note">Ticked elements can pass to {{ d.name }} in a fusion. Ailment, support and navigation skills always can.</p>
            </section>
          </div>

          <section class="pq-panel">
            <h2>Skills</h2>
            <ul class="pq-list">
              @for (s of skillRows(); track s.id) {
                <li>
                  <a [routerLink]="nav.link('skills', s.id)">
                    <span class="el-dot" [attr.data-el]="s.element" aria-hidden="true"></span>
                    <span>{{ s.name }}</span>
                    @if (s.unique) { <i class="pi pi-lock pq-muted" title="Unique — not inheritable" aria-hidden="true"></i> }
                  </a>
                  <span class="pq-side" [class.is-accent]="s.innate">{{ s.acquisition }}</span>
                </li>
              }
            </ul>
          </section>

          <section class="pq-panel">
            <h2>How to obtain</h2>
            @if (special(); as s) {
              <p>
                Special fusion of all {{ s.ingredientIds.length }} at once:
                @for (id of s.ingredientIds; track id; let last = $last) {
                  <a [routerLink]="nav.link('personas', id)">{{ personaName(id) }}</a>{{ last ? '.' : ' + ' }}
                }
              </p>
            } @else {
              <app-pq-recipe-table [recipes]="recipes()" mode="reverse" [empty]="'No pair makes ' + d.name + '. It takes three personas.'" />
              <p class="pq-note">Pairs only. <a [routerLink]="nav.link('fusion', 'calculator')" [queryParams]="{ target: d.id }">Three-persona recipes</a> are on the calculator.</p>
            }
          </section>

          <section class="pq-panel">
            <h2>Fuses into</h2>
            <p class="pq-note">Every result of fusing {{ d.name }} with one other persona.</p>
            <app-pq-recipe-table [recipes]="fusionsFrom()" mode="forward" [empty]="d.name + ' fuses with nothing under the current unlock settings.'" />
          </section>
        </article>
      } @else {
        <div class="pq-missing">
          <p>There is no persona with id “{{ id() }}” on file.</p>
          <a class="pq-btn" [routerLink]="nav.link('personas')">Back to personas</a>
        </div>
      }
    } @else {
      <app-load-state [loading]="data.loading()" [error]="data.error()" (retry)="data.retry()" />
    }
  `,
})
export class PersonaDetail {
  protected readonly data = inject(PqDataService);
  protected readonly nav = inject(GameRouteContext);
  protected readonly compendium = inject(PqCompendiumStore);
  private readonly fusion = inject(PqFusionStore);
  private readonly route = inject(ActivatedRoute);

  protected readonly inheritElements = PQ_INHERIT_ELEMENTS;
  protected readonly kindLabel = KIND_LABEL;
  protected readonly unlockLabel = UNLOCK_LABEL;
  protected readonly arcanaLabel = arcanaLabel;
  protected readonly inheritRow = inheritRow;

  protected readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });

  protected readonly persona = computed<Persona | undefined>(() => this.data.personasById().get(this.id()));
  protected readonly registered = computed(() => this.compendium.entryMap().get(this.id()));

  protected readonly skillRows = computed(() => {
    const d = this.persona();
    if (!d) return [];
    return d.learnedSkills.map((ls) => {
      const skill = this.data.skillsById().get(ls.skillId);
      return {
        id: ls.skillId,
        name: skill?.name ?? ls.skillId,
        element: skill?.element ?? 'passive',
        unique: skill?.unique ?? false,
        acquisition: formatAcquisition(ls),
        innate: ls.kind === 'innate',
      };
    });
  });

  protected readonly special = computed(() => this.fusion.specialFor(this.id()));
  protected readonly recipes = computed(() => this.fusion.recipesFor(this.id()));
  protected readonly fusionsFrom = computed(() => this.fusion.fusionsFrom(this.id()));

  protected register(d: Persona): void {
    this.compendium.upsert({ personaId: d.id, level: d.level, skillIds: nativeSkills(d) });
  }

  protected cost(d: Persona): string {
    return formatNumber(summonCost(d));
  }

  protected personaName(id: string): string {
    return this.data.personasById().get(id)?.name ?? id;
  }
}
