import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type RaahStepperState = 'pending' | 'current' | 'complete' | 'error';

export interface RaahStepperStep {
  key: string;
  label: string;
  state: RaahStepperState;
}

@Component({
  selector: 'app-raah-stepper',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Route steps" class="mb-4">
      <ol class="flex items-center gap-1 overflow-x-auto pb-1">
        @for (step of steps(); track step.key; let last = $last) {
          <li class="flex min-w-0 flex-1 items-center gap-1">
            <button
              type="button"
              class="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              [class]="step.state === 'current' ? 'text-indigo-700' : 'text-slate-500'"
              [attr.aria-current]="step.state === 'current' ? 'step' : null"
              (click)="stepSelected.emit(step.key)"
            >
              <span
                [class]="badgeClass(step.state)"
                class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs"
                aria-hidden="true"
              >
                @if (step.state === 'complete') {
                  <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fill-rule="evenodd"
                      d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
                      clip-rule="evenodd"
                    />
                  </svg>
                } @else if (step.state === 'error') {
                  <span class="h-2 w-2 rounded-full bg-red-600"></span>
                } @else {
                  {{ $index + 1 }}
                }
              </span>
              <span class="truncate">{{ step.label }}</span>
            </button>
            @if (!last) {
              <span class="h-px w-3 shrink-0 bg-slate-200" aria-hidden="true"></span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
})
export class RaahStepperComponent {
  readonly steps = input.required<RaahStepperStep[]>();
  readonly stepSelected = output<string>();

  protected badgeClass(state: RaahStepperState): string {
    switch (state) {
      case 'complete':
        return 'border-indigo-600 bg-indigo-600 text-white';
      case 'current':
        return 'border-indigo-600 bg-white text-indigo-700';
      case 'error':
        return 'border-red-300 bg-white text-red-700';
      default:
        return 'border-slate-300 bg-white text-slate-500';
    }
  }
}
