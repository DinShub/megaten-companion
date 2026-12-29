import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { GameRouteContext } from '../../../../shared/game-route';
import { InheritMask } from '../../../../shared/inherit-mask/inherit-mask';
import { LoadState } from '../../../../shared/load-state/load-state';
import { OwnershipBadge } from '../../../../shared/ownership-badge/ownership-badge';
import { PersonaPicker } from '../../../../shared/persona-picker/persona-picker';
import { SkillChip } from '../../../../shared/skill-chip/skill-chip';
import { PqDataService } from '../../data/pq-data.service';
import type { FusionOutcome, FusionPath, FusionSuccess, Recipe } from '../../fusion';
import type { Persona } from '../../model';
import { arcanaLabel, formatAcquisition, inheritNote, inheritRow, KIND_LABEL, PQ_INHERIT_ELEMENTS, UNLOCK_LABEL } from '../../ui/pq-format';
import { PqRecipeTable } from '../../ui/pq-recipe-table';
import { PqFusionStore } from './pq-fusion.store';

type Mode = 'forward' | 'reverse';

const PATH_LABEL: Record<FusionPath, string> = {
  normal: 'Normal fusion',
  'same-arcana': 'Same-arcana fusion',
  triple: 'Triple fusion',
  special: 'Special fusion',
};

/**
 * The PQ fusion calculator: **forward** (two personas, or three for a triple →
 * the result, its level gate and the inheritable-skill pool with refused skills
 * greyed and labelled) and **reverse** (target → every pair, its special recipe,
 * and on request every triple). `?target=<id>` deep-links reverse mode;
 * `?a=&b=&c=` deep-links a forward fusion.
 *
 * The Two Teams skin paints `.calc__stage` as the split screen: the first parent
 * on Persona 3's blue half, the second on Persona 4's yellow half, and the result
 * on a black card over the seam. The markup reads the same without it.
 */
@Component({
  selector: 'app-pq-fusion-calculator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LoadState, PersonaPicker, OwnershipBadge, InheritMask, SkillChip, PqRecipeTable],
  template: `
    @if (data.ready()) {
      <div class="pq-page">
        <div class="calc__modes">
          <h1>Persona fusion</h1>
          <div class="pq-seg" role="group" aria-label="Fusion mode">
            <button type="button" [class.is-on]="view() === 'pair'" [attr.aria-pressed]="view() === 'pair'" (click)="setCount(2)">Pair</button>
            <button type="button" [class.is-on]="view() === 'triple'" [attr.aria-pressed]="view() === 'triple'" (click)="setCount(3)">Triple</button>
            <button type="button" [class.is-on]="view() === 'reverse'" [attr.aria-pressed]="view() === 'reverse'" (click)="mode.set('reverse')">Reverse</button>
          </div>
        </div>

        @if (mode() === 'forward') {
          <section class="calc__stage" [class.is-three]="slots().length === 3" aria-label="Fusion">
            <div class="calc__art" aria-hidden="true"></div>
            @for (slot of slots(); track $index; let i = $index) {
              <div class="calc__par" [class]="'calc__par--' + 'abc'[i]">
                <span class="calc__label">{{ slotLabel[i] }}</span>
                @if (slot; as id) {
                  <a class="calc__pick" [routerLink]="nav.link('personas', id)">{{ store.personaName(id) }}</a>
                  <span class="calc__meta">{{ meta(id) }}</span>
                  <span class="calc__tools">
                    <app-ownership-badge [registered]="store.isOwned(id)" [level]="store.ownedLevel(id)" />
                    <button type="button" class="pq-btn" (click)="setSlot(i, null)" [attr.aria-label]="'Change ' + slotLabel[i].toLowerCase()">Change</button>
                  </span>
                } @else {
                  <app-persona-picker [options]="store.pickerOptions()" [(compendiumOnly)]="rosterMode" placeholder="Search personas…" (picked)="setSlot(i, $event.id)" />
                }
              </div>
            }
            <div class="calc__mid" aria-live="polite">
              <!-- Keyed on the fusion, so the card pops again for a new one. -->
              @for (run of [fusionKey()]; track run) {
                <div class="calc__card">
                  @if (result(); as r) {
                    <span class="calc__arcana">{{ arcanaLabel(r.arcana) }}</span>
                    <h2 class="calc__name" [class.is-long]="r.name.length > 11"><a [routerLink]="nav.link('personas', r.id)">{{ r.name }}</a></h2>
                    <dl class="calc__nums">
                      <div><dt>Level</dt><dd>{{ r.level }}</dd></div>
                      <div><dt>HP</dt><dd>+{{ r.hp }}</dd></div>
                      <div><dt>SP</dt><dd>+{{ r.sp }}</dd></div>
                    </dl>
                    <app-ownership-badge [registered]="store.isOwned(r.id)" [level]="store.ownedLevel(r.id)" />
                  } @else if (failure(); as message) {
                    <p role="alert">{{ message }}</p>
                  } @else {
                    <p>Pick {{ slots().length === 2 ? 'two personas' : 'three personas' }} to see what they make.</p>
                  }
                </div>
              }
            </div>
          </section>

          @if (success(); as o) {
            @if (result(); as r) {
              <p class="calc__why"><strong>{{ pathLabel[o.path] }}.</strong> {{ why(o) }}</p>
              @if (o.blockedByLevel) {
                <p class="pq-warn"><i class="pi pi-lock" aria-hidden="true"></i> <span>{{ r.name }} is level {{ r.level }}, above yours (Lv {{ store.protagonistLevel() }}). <a [routerLink]="nav.link('settings')">Raise it or lift the cap</a>.</span></p>
              }
              @if (o.clampedToCeiling) {
                <p class="pq-warn"><i class="pi pi-arrow-up" aria-hidden="true"></i> <span>The parents average above every {{ arcanaLabel(r.arcana) }} persona, so you get the highest one.</span></p>
              }
              <div class="pq-cols">
                <section class="pq-panel">
                  <h2>Skills to pass on</h2>
                  @if (inheritRows().length) {
                    <ul class="calc__skills">
                      @for (s of inheritRows(); track s.id) {
                        <li [class.is-off]="!s.eligible">
                          <app-skill-chip [name]="s.name" [element]="s.element" [unique]="s.note === 'Unique'" />
                          @if (s.note) { <small class="pq-muted">{{ s.note }}</small> }
                        </li>
                      }
                    </ul>
                    <p class="pq-note">Everything the parents carry (your registered skills for ones you own), checked against what {{ r.name }} can take. You pick which ones to keep in-game; a persona holds six.</p>
                  } @else {
                    <p class="pq-muted">No parent carries a skill to pass on.</p>
                  }
                </section>
                <section class="pq-panel">
                  <h2>Can inherit</h2>
                  <app-inherit-mask [allowed]="inheritRow(r.inherits)" [elements]="inheritElements" />
                  <h2>Learns by itself</h2>
                  <ul class="pq-list">
                    @for (s of ownSkills(); track s.id) {
                      <li>
                        <a [routerLink]="nav.link('skills', s.id)"><span class="el-dot" [attr.data-el]="s.element" aria-hidden="true"></span>{{ s.name }}</a>
                        <span class="pq-side" [class.is-accent]="s.innate">{{ s.when }}</span>
                      </li>
                    }
                  </ul>
                </section>
              </div>
            }
          }
        } @else {
          <section class="calc__stage is-reverse" aria-label="Target">
            <div class="calc__art" aria-hidden="true"></div>
            <div class="calc__mid">
              <div class="calc__card">
                @if (target(); as t) {
                  <span class="calc__arcana">{{ arcanaLabel(t.arcana) }}</span>
                  <h2 class="calc__name" [class.is-long]="t.name.length > 11"><a [routerLink]="nav.link('personas', t.id)">{{ t.name }}</a></h2>
                  <p class="calc__meta">Level {{ t.level }} · {{ kindLabel[t.kind] }}</p>
                  <button type="button" class="pq-btn" (click)="setTarget(null)">Change target</button>
                } @else {
                  <span class="calc__label">Which persona do you want?</span>
                  <app-persona-picker [options]="store.pickerOptions()" [compendiumOnly]="false" placeholder="Search personas…" (picked)="setTarget($event.id)" />
                }
              </div>
            </div>
          </section>

          @if (target(); as t) {
            @if (t.unlock; as u) { <p class="pq-warn"><i class="pi pi-lock" aria-hidden="true"></i> <span>{{ unlockLabel[u.group] }}: {{ u.condition }}.</span></p> }
            @if (special(); as s) {
              <section class="pq-panel">
                <h2>Special recipe</h2>
                <p class="calc__special">
                  @for (id of s.ingredientIds; track id; let i = $index) {
                    @if (i > 0) { <span class="pq-plus" aria-hidden="true">+</span> }
                    <a [routerLink]="nav.link('personas', id)">
                      @if (store.isOwned(id)) { <i class="pi pi-check-circle pq-owned" aria-label="In your compendium"></i> }
                      {{ store.personaName(id) }}
                    </a>
                  }
                </p>
                <p class="pq-note">{{ t.name }} only comes from this recipe, all {{ s.ingredientIds.length }} at once.</p>
              </section>
            } @else {
              <section class="pq-panel">
                <h2>Pairs</h2>
                <app-pq-recipe-table [recipes]="recipes()" mode="reverse" [empty]="'No pair makes ' + t.name + '. Try three personas below.'" />
              </section>
              <section class="pq-panel">
                <h2>Triples</h2>
                @if (showTriples()) {
                  <app-pq-recipe-table [recipes]="triples()" mode="reverse" [empty]="'No triple makes ' + t.name + ' either, with your unlock settings.'" />
                } @else {
                  <p class="pq-note">There can be thousands of three-persona recipes, so they're worked out when you ask.</p>
                  <button type="button" class="pq-btn" (click)="showTriples.set(true)">Find triples</button>
                }
              </section>
            }
          }
        }
      </div>
    } @else {
      <app-load-state [loading]="data.loading()" [error]="data.error()" (retry)="data.retry()" />
    }
  `,
  styles: `
    .calc__modes { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem 1rem; h1 { margin: 0; } }
    .calc__stage { position: relative; display: grid; grid-template-columns: 1fr minmax(0, 1.5fr) 1fr; align-items: center; gap: 1rem 2rem; > * { min-width: 0; } }
    .calc__par { display: flex; flex-direction: column; align-items: flex-start; gap: 0.3rem; app-persona-picker { width: 100%; } }
    .calc__par--a { grid-area: 1 / 1; }
    .calc__par--b { grid-area: 1 / 3; }
    .calc__par--c { grid-area: 2 / 2; align-items: center; }
    .calc__mid { grid-area: 1 / 2; }
    .calc__tools { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .calc__card { display: flex; flex-direction: column; align-items: center; gap: 0.6rem; text-align: center; p { margin: 0; } app-persona-picker { width: 100%; text-align: left; } }
    .calc__name { margin: 0; overflow-wrap: anywhere; }
    .calc__nums { display: flex; gap: 1.8rem; margin: 0; div { display: flex; flex-direction: column-reverse; } dd { margin: 0; } }
    .calc__why { margin: 0; }
    .calc__special { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem 0.5rem; margin: 0; }
    .calc__skills { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0; padding: 0; list-style: none;
      li { display: inline-flex; align-items: center; gap: 0.3rem; } .is-off { opacity: 0.6; } small { font-size: 0.75rem; } }
    @media (max-width: 767.98px) {
      .calc__stage { grid-template-columns: 1fr 1fr; }
      .calc__par--b { grid-area: 1 / 2; }
      .calc__par--c { grid-area: 2 / 1 / auto / span 2; }
      .calc__mid { grid-area: 3 / 1 / auto / span 2; }
      .is-reverse .calc__mid { grid-row: 1; }
    }
  `,
})
export class PqFusionCalculator {
  protected readonly data = inject(PqDataService);
  protected readonly store = inject(PqFusionStore);
  protected readonly nav = inject(GameRouteContext);
  private readonly route = inject(ActivatedRoute);

  protected readonly pathLabel = PATH_LABEL;
  protected readonly kindLabel = KIND_LABEL;
  protected readonly unlockLabel = UNLOCK_LABEL;
  protected readonly slotLabel = ['First persona', 'Second persona', 'Third persona'];
  protected readonly arcanaLabel = arcanaLabel;
  protected readonly inheritRow = inheritRow;
  protected readonly inheritElements = PQ_INHERIT_ELEMENTS;

  private readonly query = this.route.snapshot.queryParamMap;
  protected readonly mode = signal<Mode>(this.query.get('target') ? 'reverse' : 'forward');
  protected readonly slots = signal<(string | null)[]>(
    this.query.get('c') ? [this.query.get('a'), this.query.get('b'), this.query.get('c')] : [this.query.get('a'), this.query.get('b')],
  );
  protected readonly rosterMode = signal(true);
  protected readonly targetId = signal<string | null>(this.query.get('target'));
  protected readonly showTriples = signal(false);

  /** Which of the three mode buttons is on. */
  protected readonly view = computed(() => (this.mode() === 'reverse' ? 'reverse' : this.slots().length === 3 ? 'triple' : 'pair'));

  private readonly parentIds = computed(() => this.slots().filter((id): id is string => id != null));

  /** Identifies the fusion on screen, so the result re-renders (and replays) when it changes. */
  protected readonly fusionKey = computed(() => this.parentIds().join('+'));

  protected readonly outcome = computed<FusionOutcome | null>(() => {
    const engine = this.store.engine();
    const ids = this.parentIds();
    return engine && ids.length === this.slots().length ? engine.fuse(ids, this.store.ctx()) : null;
  });

  protected readonly success = computed<FusionSuccess | null>(() => {
    const o = this.outcome();
    return o?.ok ? o : null;
  });
  protected readonly failure = computed(() => {
    const o = this.outcome();
    return o && !o.ok ? o.message : null;
  });
  protected readonly result = computed<Persona | undefined>(() => {
    const o = this.success();
    return o ? this.store.persona(o.resultId) : undefined;
  });

  protected readonly ownSkills = computed(() =>
    (this.result()?.learnedSkills ?? []).map((ls) => {
      const skill = this.store.skill(ls.skillId);
      return { id: ls.skillId, name: skill?.name ?? ls.skillId, element: skill?.element ?? 'passive', innate: ls.kind === 'innate', when: formatAcquisition(ls) };
    }),
  );

  protected readonly inheritRows = computed(() => {
    const engine = this.store.engine();
    const o = this.outcome();
    if (!engine || !o?.ok) return [];
    return engine
      .inheritableSkills(this.parentIds(), o.resultId, this.store.ctx())
      .map((e) => {
        const skill = this.store.skill(e.skillId);
        return { id: e.skillId, name: skill?.name ?? e.skillId, element: skill?.element ?? 'passive', eligible: e.eligible, note: inheritNote(e.reason, e.blockingElement) };
      })
      .sort((a, b) => Number(b.eligible) - Number(a.eligible) || a.name.localeCompare(b.name));
  });

  protected readonly target = computed(() => {
    const id = this.targetId();
    return id ? this.store.persona(id) : undefined;
  });

  protected readonly special = computed<Recipe | null>(() => {
    const id = this.targetId();
    return id ? this.store.specialFor(id) : null;
  });

  protected readonly recipes = computed(() => {
    const id = this.targetId();
    return id ? this.store.recipesFor(id) : [];
  });

  protected readonly triples = computed(() => {
    const id = this.targetId();
    return id && this.showTriples() ? this.store.triplesFor(id) : [];
  });

  /** How the rule got to this result, in the game's own terms. */
  protected why(o: FusionSuccess): string {
    const r = this.store.persona(o.resultId);
    const name = (id: string) => this.store.personaName(id);
    const ids = this.parentIds();
    const arcana = r ? arcanaLabel(r.arcana) : '';
    // Levels are whole, so "at or below 6.5" is 6 and "from 12.25" is 13.
    const target = Math[o.path === 'same-arcana' ? 'floor' : 'ceil'](o.targetLevel ?? 0);
    const bumped = o.bumped ? ', skipping a parent' : '';
    switch (o.path) {
      case 'special':
        return `${ids.map(name).join(' + ')} is a fixed recipe for ${r?.name}.`;
      case 'same-arcana':
        return `Two ${arcana} personas stay ${arcana}: the highest one at or below Lv ${target}.`;
      case 'normal': {
        const [a, b] = ids.map((id) => arcanaLabel(this.store.persona(id)?.arcana ?? ''));
        return `${a} and ${b} make ${arcana}: the first one from Lv ${target}${bumped}.`;
      }
      case 'triple': {
        const lead = o.leadId ? this.store.persona(o.leadId) : undefined;
        const others = ids.filter((id) => id !== o.leadId).map(name).join(' and ');
        return `${lead?.name} leads as ${arcanaLabel(lead?.arcana ?? '')}. ${others} count as ${arcanaLabel(o.intermediateArcana ?? '')}. Together they make ${arcana}: the first one from Lv ${target}${bumped}.`;
      }
    }
  }

  protected setCount(n: 2 | 3): void {
    this.mode.set('forward');
    this.slots.update((s) => (n === 3 ? [...s.slice(0, 2), s[2] ?? null] : s.slice(0, 2)));
  }

  protected setSlot(i: number, id: string | null): void {
    this.slots.update((s) => s.map((v, idx) => (idx === i ? id : v)));
  }

  protected setTarget(id: string | null): void {
    this.targetId.set(id);
    this.showTriples.set(false);
  }

  protected meta(id: string): string {
    const d = this.store.persona(id);
    return d ? `${arcanaLabel(d.arcana)} · Lv ${d.level}` : '';
  }
}
