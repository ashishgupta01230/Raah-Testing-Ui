import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  output,
} from '@angular/core';

export type RaahConfirmTone = 'primary' | 'danger';

@Component({
  selector: 'app-raah-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          class="absolute inset-0 bg-slate-900/40"
          aria-hidden="true"
          (click)="handleCancel()"
        ></div>
        <div
          class="relative z-10 w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
          role="alertdialog"
          aria-modal="true"
          [attr.aria-label]="title()"
          [attr.aria-describedby]="'raah-confirm-message'"
        >
          <h2 class="text-lg font-semibold text-slate-900">{{ title() }}</h2>
          <p id="raah-confirm-message" class="mt-2 text-sm leading-6 text-slate-600">
            {{ message() }}
          </p>
          <div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              [disabled]="loading()"
              (click)="handleCancel()"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              [class]="confirmClass()"
              [disabled]="loading()"
              (click)="confirmed.emit()"
            >
              {{ loading() ? workingLabel() : confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class RaahConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly workingLabel = input('Working\u2026');
  readonly tone = input<RaahConfirmTone>('primary');
  readonly loading = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly confirmClass = computed(() => {
    const base =
      'inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-white transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60';
    return this.tone() === 'danger'
      ? `${base} bg-red-700 hover:bg-red-800 focus-visible:ring-red-600`
      : `${base} bg-indigo-600 hover:bg-indigo-700 focus-visible:ring-indigo-500`;
  });

  protected handleCancel(): void {
    if (!this.loading()) {
      this.cancelled.emit();
    }
  }

  @HostListener('document:keydown.escape')
  protected handleEscape(): void {
    if (this.open()) {
      this.handleCancel();
    }
  }
}
