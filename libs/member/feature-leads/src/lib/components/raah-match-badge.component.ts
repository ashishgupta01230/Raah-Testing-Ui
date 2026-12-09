import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { raahMatchTypeLabel, raahMatchTypeIsMatch } from '../utils/raah-match-display.utils';

@Component({
  selector: 'app-raah-match-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      [class]="badgeClass()"
      class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset"
    >
      @if (isFullRoute()) {
        <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M5.75 2.5a.75.75 0 0 0-.75.75v14.5a.75.75 0 0 0 1.5 0V3.25a.75.75 0 0 0-.75-.75Zm8.5 0a.75.75 0 0 0-.75.75v14.5a.75.75 0 0 0 1.5 0V3.25a.75.75 0 0 0-.75-.75ZM8.5 9.25a.75.75 0 0 1 .75-.75h1.5a.75.75 0 0 1 0 1.5h-1.5a.75.75 0 0 1-.75-.75Z"
            clip-rule="evenodd"
          />
        </svg>
      } @else if (isSegment()) {
        <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M4.75 5.5a2.25 2.25 0 0 1 4.5 0v9a2.25 2.25 0 0 0 4.5 0V5.5a.75.75 0 0 1 1.5 0v9a3.75 3.75 0 0 1-7.5 0v-9a.75.75 0 0 0-1.5 0v9a.75.75 0 0 1-1.5 0v-9Z"
            clip-rule="evenodd"
          />
        </svg>
      } @else {
        <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM6.28 6.28a.75.75 0 0 1 1.06 0L10 8.94l2.66-2.66a.75.75 0 1 1 1.06 1.06L11.06 10l2.66 2.66a.75.75 0 1 1-1.06 1.06L10 11.06l-2.66 2.66a.75.75 0 0 1-1.06-1.06L8.94 10 6.28 7.34a.75.75 0 0 1 0-1.06Z"
            clip-rule="evenodd"
          />
        </svg>
      }
      {{ label() }}
    </span>
  `,
})
export class RaahMatchBadgeComponent {
  readonly matchType = input<string | null | undefined>(null);
  readonly overrideLabel = input<string | null | undefined>(null);

  protected readonly isFullRoute = computed(() => this.matchType() === 'FullRoute');
  protected readonly isSegment = computed(() => this.matchType() === 'UsefulSegment');
  protected readonly label = computed(
    () => this.overrideLabel() ?? raahMatchTypeLabel(this.matchType()),
  );

  protected readonly badgeClass = computed(() => {
    if (this.isFullRoute()) {
      return 'bg-green-50 text-green-800 ring-green-200';
    }
    if (this.isSegment()) {
      return 'bg-sky-50 text-sky-800 ring-sky-200';
    }
    return 'bg-slate-100 text-slate-500 ring-slate-200';
  });

  protected readonly hasIcon = computed(() => raahMatchTypeIsMatch(this.matchType()));
}
