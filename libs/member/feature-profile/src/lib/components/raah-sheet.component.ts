import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  input,
  output,
} from '@angular/core';

@Component({
  selector: 'app-raah-sheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
        <div
          class="absolute inset-0 bg-slate-900/40"
          aria-hidden="true"
          (click)="closed.emit()"
        ></div>
        <section
          class="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl sm:rounded-2xl sm:p-6"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="title()"
        >
          <div class="flex items-start justify-between gap-4">
            <h2 class="text-lg font-semibold text-slate-900">{{ title() }}</h2>
            <button
              type="button"
              class="-mr-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
              aria-label="Close"
              (click)="closed.emit()"
            >
              <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z"
                />
              </svg>
            </button>
          </div>
          <div class="mt-4">
            <ng-content />
          </div>
        </section>
      </div>
    }
  `,
})
export class RaahSheetComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  protected handleEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}
