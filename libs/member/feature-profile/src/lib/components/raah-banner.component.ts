import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

export type RaahBannerTone = 'info' | 'success' | 'warning' | 'error';

@Component({
  selector: 'app-raah-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="containerClass()" [attr.role]="role()">
      <div class="flex items-start gap-3">
        <svg
          class="mt-0.5 h-5 w-5 shrink-0"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fill-rule="evenodd"
            d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-11.25a.75.75 0 0 0-1.5 0v4.5a.75.75 0 0 0 1.5 0v-4.5ZM10 15a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
            clip-rule="evenodd"
          />
        </svg>
        <div class="min-w-0 flex-1 text-sm">
          <p class="font-medium">{{ message() }}</p>
          <ng-content />
        </div>
        @if (dismissible()) {
          <button
            type="button"
            class="-mr-1 inline-flex h-8 w-8 items-center justify-center rounded-full opacity-70 transition hover:bg-black/5 hover:opacity-100"
            aria-label="Dismiss"
            (click)="dismissed.emit()"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"
              />
            </svg>
          </button>
        }
      </div>
    </div>
  `,
})
export class RaahBannerComponent {
  readonly tone = input<RaahBannerTone>('info');
  readonly message = input.required<string>();
  readonly dismissible = input(false);
  readonly dismissed = output<void>();

  protected readonly role = computed(() => {
    const tone = this.tone();
    return tone === 'error' || tone === 'warning' ? 'alert' : 'status';
  });

  protected readonly containerClass = computed(() => {
    const base = 'rounded-xl border p-3.5';
    switch (this.tone()) {
      case 'success':
        return `${base} border-green-200 bg-green-50 text-green-800`;
      case 'warning':
        return `${base} border-amber-200 bg-amber-50 text-amber-800`;
      case 'error':
        return `${base} border-red-200 bg-red-50 text-red-800`;
      default:
        return `${base} border-sky-200 bg-sky-50 text-sky-800`;
    }
  });
}
