import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RaahLeadSharedPoint } from '@org/shared-models';

@Component({
  selector: 'app-raah-shared-points',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center gap-1.5" [attr.aria-label]="ariaLabel()">
      @for (point of points(); track point.order; let last = $last) {
        <span class="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-800 ring-1 ring-inset ring-green-200">
          <span aria-hidden="true">&#9679;</span>
          {{ point.name }}
        </span>
        @if (!last) {
          <span class="text-xs text-slate-400" aria-hidden="true">&rarr;</span>
        }
      }
    </div>
    @if (variantNames().length) {
      <p class="mt-1 text-xs text-slate-500">
        Matched as {{ variantLabel() }}
      </p>
    }
  `,
})
export class RaahSharedPointsComponent {
  readonly points = input<RaahLeadSharedPoint[]>([]);

  protected readonly variantNames = computed(() =>
    this.points()
      .filter((point) => point.matchedName && point.matchedName !== point.name)
      .map((point) => `${point.name} = ${point.matchedName}`),
  );

  protected readonly variantLabel = computed(() => this.variantNames().join(' · '));

  protected readonly ariaLabel = computed(
    () => `Shared points: ${this.points().map((point) => point.name).join(', ')}`,
  );
}
