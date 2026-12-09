import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RaahNewLeadsBlock } from '@org/shared-models';
import { raahDisplayName, raahMatchTypeLabel } from '../utils/raah-match-display.utils';

@Component({
  selector: 'app-raah-new-leads-block',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rounded-xl border border-slate-200 bg-white shadow-sm" aria-labelledby="new-leads-heading">
      <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-4">
        <div>
          <h2 id="new-leads-heading" class="text-base font-semibold text-slate-900">
            {{ heading() }}
          </h2>
          @if (block(); as data) {
            <p class="mt-0.5 text-sm text-slate-500">
              {{ data.total }} {{ data.total === 1 ? 'new match' : 'new matches' }}
              <span aria-hidden="true">&middot;</span>
              {{ data.going }} going
              <span aria-hidden="true">&middot;</span>
              {{ data.ret }} return
            </p>
          }
        </div>
        <a
          routerLink="/leads"
          class="inline-flex min-h-9 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          See all matches
        </a>
      </div>

      @if (loading()) {
        <div class="space-y-3 p-4" aria-hidden="true">
          <div class="h-10 animate-pulse rounded bg-slate-100"></div>
          <div class="h-10 animate-pulse rounded bg-slate-100"></div>
        </div>
      } @else if (error()) {
        <div class="p-4">
          <p class="text-sm text-red-700" role="alert">{{ error() }}</p>
          <button
            type="button"
            class="mt-2 inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white transition hover:bg-red-800"
            (click)="retry.emit()"
          >
            Try again
          </button>
        </div>
      } @else if (!block() || block()!.total === 0) {
        <div class="p-5 text-center">
          <p class="text-sm font-medium text-slate-700">No new matches yet</p>
          <p class="mt-1 text-sm text-slate-500">
            We check your route whenever it changes. New matches will appear here.
          </p>
          <a
            routerLink="/route"
            class="mt-3 inline-flex min-h-9 items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Review my route
          </a>
        </div>
      } @else {
        <ul class="divide-y divide-slate-100">
          @for (item of block()!.top; track item.leadId) {
            <li>
              <a
                [routerLink]="['/leads', item.leadId]"
                class="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50"
              >
                <div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-slate-900">
                    {{ name(item.fullName) }}
                  </p>
                  <p class="mt-0.5 text-xs text-slate-500">
                    Going: {{ matchLabel(item.goingMatchType) }}
                    <span aria-hidden="true">&middot;</span>
                    Return: {{ matchLabel(item.returnMatchType) }}
                  </p>
                </div>
                <span class="text-xs text-slate-400" aria-hidden="true">&rarr;</span>
              </a>
            </li>
          }
        </ul>
        @if (block()!.total > block()!.top.length) {
          <div class="border-t border-slate-100 p-3 text-center">
            <a
              routerLink="/leads"
              class="text-sm font-semibold text-indigo-700 hover:text-indigo-800"
            >
              View all {{ block()!.total }} matches
            </a>
          </div>
        }
      }
    </section>
  `,
})
export class RaahNewLeadsBlockComponent {
  readonly block = input<RaahNewLeadsBlock | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly retry = output<void>();

  protected readonly heading = computed(
    () => this.block()?.heading?.trim() || 'New matches for you',
  );

  protected name(value: string): string {
    return raahDisplayName(value);
  }

  protected matchLabel(value: string): string {
    return raahMatchTypeLabel(value);
  }
}
