import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/**
 * Renders nothing; exists only to carry the detail-page half of the shared
 * PQ styles (encapsulation off, scoped under `.pq`). Mounted once by
 * PqLayout, so the rules load with the game's lazy chunk. A second host is
 * needed only because one stylesheet would exceed the per-component budget.
 */
@Component({
  selector: 'app-pq-detail-styles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '',
  styleUrl: './pq-detail-styles.scss',
})
export class PqDetailStyles {}
