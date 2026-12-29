import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { VariantService } from '../../core/variant/variant.service';
import type { GameDefinition } from '../../games/game.model';

/**
 * The switch between a game's variants: one pressed button per option. Renders
 * nothing for a game without any. Styled by the skin that has them
 * (`.variant-switch`), so it adds no CSS to the shell.
 */
@Component({
  selector: 'app-variant-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (game().theme.variants; as v) {
      <div class="variant-switch" role="group" [attr.aria-label]="v.label">
        @for (o of v.options; track o.id) {
          <button type="button" [attr.data-variant-option]="o.id" [attr.aria-pressed]="o.id === current()" (click)="variants.choose(game(), o.id)">{{ o.label }}</button>
        }
      </div>
    }
  `,
})
export class VariantSwitch {
  protected readonly variants = inject(VariantService);
  readonly game = input.required<GameDefinition>();
  protected readonly current = computed(() => this.variants.themeFor(this.game()).variant);
}
