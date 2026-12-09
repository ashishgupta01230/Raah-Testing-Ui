import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-raah-page-header',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mb-4 flex items-start gap-3">
      <a
        [routerLink]="backRoute()"
        class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        aria-label="Go back"
      >
        <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M12.78 15.78a.75.75 0 0 1-1.06 0l-5.25-5.25a.75.75 0 0 1 0-1.06l5.25-5.25a.75.75 0 0 1 1.06 1.06L8.06 10l4.72 4.72a.75.75 0 0 1 0 1.06Z"
            clip-rule="evenodd"
          />
        </svg>
      </a>
      <div class="min-w-0 flex-1 pt-1.5">
        <h1 class="truncate text-xl font-semibold text-slate-900">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="mt-0.5 text-sm text-slate-500">{{ subtitle() }}</p>
        }
      </div>
      <div class="flex shrink-0 items-center gap-2 pt-1">
        <ng-content />
      </div>
    </div>
  `,
})
export class RaahPageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly backRoute = input('/me');
}
