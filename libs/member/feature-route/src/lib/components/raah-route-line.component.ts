import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RaahRouteLeg } from '@org/shared-models';

@Component({
  selector: 'app-raah-route-line',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="space-y-0" [attr.aria-label]="ariaLabel()">
      @for (point of points(); track $index; let first = $first; let last = $last) {
        <li class="flex items-start gap-3">
          <div class="flex flex-col items-center">
            <span
              class="mt-1 inline-flex h-3 w-3 shrink-0 rounded-full border-2"
              [class]="
                first || last
                  ? 'border-indigo-600 bg-indigo-600'
                  : 'border-indigo-400 bg-white'
              "
              aria-hidden="true"
            ></span>
            @if (!last) {
              <span class="h-6 w-px bg-indigo-200" aria-hidden="true"></span>
            }
          </div>
          <div class="min-w-0 flex-1 pb-2" [class.pb-0]="last">
            <p class="truncate text-sm text-slate-800" [class.font-medium]="first || last">
              {{ point }}
            </p>
            @if (first) {
              <p class="text-xs text-slate-500">Start</p>
            }
            @if (last) {
              <p class="text-xs text-slate-500">End</p>
            }
          </div>
        </li>
      }
    </ol>
  `,
})
export class RaahRouteLineComponent {
  readonly leg = input<RaahRouteLeg | null>(null);
  readonly label = input('Route');

  protected readonly points = computed(() =>
    (this.leg()?.points ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((point) => point.name),
  );

  protected readonly ariaLabel = computed(() => `${this.label()} points`);
}
