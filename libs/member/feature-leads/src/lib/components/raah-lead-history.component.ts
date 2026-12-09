import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RaahLeadHistoryItem } from '@org/shared-models';
import { RaahLeadService } from '@org/api-services';
import { RaahBannerComponent } from '@org/member-feature-profile';
import { raahDateTimeLabel, raahHistoryEventLabel } from '../utils/raah-match-display.utils';

@Component({
  selector: 'app-raah-lead-history',
  standalone: true,
  imports: [RaahBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="space-y-3" aria-hidden="true">
        <div class="h-12 animate-pulse rounded-lg bg-slate-100"></div>
        <div class="h-12 animate-pulse rounded-lg bg-slate-100"></div>
        <div class="h-12 animate-pulse rounded-lg bg-slate-100"></div>
      </div>
    } @else if (error()) {
      <app-raah-banner tone="error" [message]="error() ?? ''">
        <button
          type="button"
          class="mt-2 inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white transition hover:bg-red-800"
          (click)="load()"
        >
          Try again
        </button>
      </app-raah-banner>
    } @else if (items().length === 0) {
      <p class="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-600">
        No history for this lead yet.
      </p>
    } @else {
      <ol class="relative space-y-4 border-l border-slate-200 pl-5">
        @for (item of items(); track item.occurredOnUtc + item.eventType) {
          <li class="relative">
            <span
              class="absolute -left-[27px] top-1.5 inline-block h-3 w-3 rounded-full border-2 border-white bg-indigo-500 ring-1 ring-indigo-200"
              aria-hidden="true"
            ></span>
            <p class="text-sm font-semibold text-slate-900">
              {{ label(item) }}
            </p>
            @if (item.detail) {
              <p class="mt-0.5 text-sm text-slate-600">{{ item.detail }}</p>
            }
            <p class="mt-0.5 text-xs text-slate-500">
              {{ actor(item) }} · {{ when(item) }}
            </p>
          </li>
        }
      </ol>
    }
  `,
})
export class RaahLeadHistoryComponent implements OnInit {
  private readonly leadService = inject(RaahLeadService);
  private readonly destroyRef = inject(DestroyRef);

  readonly leadId = input.required<number>();

  protected readonly items = signal<RaahLeadHistoryItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.leadService
      .getHistory(this.leadId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.items.set(items ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('We could not load this lead history right now.');
          this.loading.set(false);
        },
      });
  }

  protected label(item: RaahLeadHistoryItem): string {
    return raahHistoryEventLabel(item.eventType);
  }

  protected actor(item: RaahLeadHistoryItem): string {
    return item.actor || 'System';
  }

  protected when(item: RaahLeadHistoryItem): string {
    return raahDateTimeLabel(item.occurredOnUtc);
  }
}
