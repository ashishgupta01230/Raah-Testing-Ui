import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  RaahMatchingHealth,
  RaahMatchMixLeg,
  RaahUnmatchedStop,
} from '@org/shared-models';
import { RaahMatchingAdminService } from '@org/api-services';

@Component({
  selector: 'app-matching-health',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">Matching health</h1>
          <p class="mt-1 text-sm text-slate-600">
            How matching is performing across routes, cities and stops.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <label class="text-xs font-semibold uppercase tracking-wide text-slate-500" for="city-filter">
            City
          </label>
          <select
            id="city-filter"
            class="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            [value]="city()"
            (change)="onCityChange($event)"
          >
            <option value="all">All cities</option>
            @for (option of cityOptions(); track option) {
              <option [value]="option">{{ option }}</option>
            }
          </select>
          <label class="ml-2 text-xs font-semibold uppercase tracking-wide text-slate-500" for="period-filter">
            Period
          </label>
          <select
            id="period-filter"
            class="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            [value]="period()"
            (change)="onPeriodChange($event)"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
          <button
            type="button"
            class="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            [disabled]="loading()"
            (click)="load()"
          >
            Refresh
          </button>
        </div>
      </div>

      @if (error()) {
        <div class="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {{ error() }}
        </div>
      }

      @if (loading()) {
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          @for (item of [1, 2, 3, 4]; track item) {
            <div class="h-28 animate-pulse rounded-xl bg-slate-100"></div>
          }
        </div>
      } @else if (health(); as data) {
        <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Routes without leads</p>
            <p class="mt-2 text-3xl font-semibold text-slate-900">{{ data.noLeadRoutes }}</p>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Leads per route</p>
            <p class="mt-2 text-3xl font-semibold text-slate-900">{{ formatNumber(data.leadsPerRoute) }}</p>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Lead to request</p>
            <p class="mt-2 text-3xl font-semibold text-slate-900">{{ formatRate(data.leadToRequestRate) }}</p>
          </div>
          <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Request to accept</p>
            <p class="mt-2 text-3xl font-semibold text-slate-900">{{ formatRate(data.requestToAcceptRate) }}</p>
            <p class="mt-1 text-xs text-slate-500">
              Avg answer {{ formatNumber(data.avgHoursToAnswer) }} h
            </p>
          </div>
        </div>

        <div class="mt-6 grid gap-4 lg:grid-cols-2">
          <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 class="text-base font-semibold text-slate-900">Match mix</h2>
            @for (leg of mixLegs(); track leg.name) {
              <div class="mt-4">
                <div class="flex items-center justify-between text-sm">
                  <span class="font-medium text-slate-700">{{ leg.name }}</span>
                  <span class="text-slate-500">
                    {{ leg.full }} full · {{ leg.segment }} segment
                  </span>
                </div>
                <div class="mt-1.5 flex h-3 overflow-hidden rounded-full bg-slate-100">
                  <div class="bg-green-600" [style.width.%]="leg.fullPercent"></div>
                  <div class="bg-sky-500" [style.width.%]="leg.segmentPercent"></div>
                </div>
              </div>
            }
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 class="text-base font-semibold text-slate-900">Supply and demand</h2>
            <div class="mt-4 grid grid-cols-2 gap-3">
              <div class="rounded-lg bg-slate-50 p-3">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Saathi routes</p>
                <p class="mt-1 text-2xl font-semibold text-slate-900">{{ data.supplyDemand.saathiRoutes }}</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Raahi routes</p>
                <p class="mt-1 text-2xl font-semibold text-slate-900">{{ data.supplyDemand.raahiRoutes }}</p>
              </div>
            </div>
            <div class="mt-4">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Most used stops</h3>
              <ul class="mt-2 space-y-1.5 text-sm">
                @for (stop of data.mostUsedStops; track stop.name) {
                  <li class="flex items-center justify-between gap-2">
                    <span class="truncate text-slate-700">{{ stop.name }}</span>
                    <span class="text-slate-500">{{ stop.count }}</span>
                  </li>
                } @empty {
                  <li class="text-slate-500">No stop data yet.</li>
                }
              </ul>
            </div>
          </section>
        </div>

        <section class="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 class="text-base font-semibold text-slate-900">By city</h2>
          <div class="mt-3 overflow-x-auto">
            <table class="min-w-full text-left text-sm">
              <thead class="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th class="py-2 pr-4 font-semibold">City</th>
                  <th class="py-2 pr-4 font-semibold">Saathi routes</th>
                  <th class="py-2 pr-4 font-semibold">Raahi routes</th>
                  <th class="py-2 font-semibold">Leads</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (row of data.byCity; track row.city) {
                  <tr>
                    <td class="py-2 pr-4 font-medium text-slate-800">{{ row.city }}</td>
                    <td class="py-2 pr-4 text-slate-600">{{ row.saathiRoutes }}</td>
                    <td class="py-2 pr-4 text-slate-600">{{ row.raahiRoutes }}</td>
                    <td class="py-2 text-slate-600">{{ row.leads }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td class="py-3 text-slate-500" colspan="4">No city data for this period.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-semibold text-slate-900">Unmatched stops</h2>
              <p class="mt-0.5 text-sm text-slate-500">
                Stop names that never match another route. Check spelling variants.
              </p>
            </div>
            <span class="text-xs text-slate-500">{{ unmatchedStops().length }} stops</span>
          </div>
          <div class="mt-3 overflow-x-auto">
            <table class="min-w-full text-left text-sm">
              <thead class="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th class="py-2 pr-4 font-semibold">Stop</th>
                  <th class="py-2 pr-4 font-semibold">Variants</th>
                  <th class="py-2 font-semibold">Routes</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (row of unmatchedStops(); track row.name) {
                  <tr>
                    <td class="py-2 pr-4 font-medium text-slate-800">{{ row.name }}</td>
                    <td class="py-2 pr-4 text-slate-600">{{ variants(row) }}</td>
                    <td class="py-2 text-slate-600">{{ row.routeCount }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td class="py-3 text-slate-500" colspan="3">No unmatched stops. Nice.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      } @else if (!error()) {
        <div class="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p class="text-sm text-slate-600">No matching data available yet.</p>
        </div>
      }
    </div>
  `,
})
export class MatchingHealthPage implements OnInit {
  private readonly service = inject(RaahMatchingAdminService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly health = signal<RaahMatchingHealth | null>(null);
  protected readonly unmatchedStops = signal<RaahUnmatchedStop[]>([]);
  protected readonly cityOptions = signal<string[]>([]);
  protected readonly city = signal('all');
  protected readonly period = signal('30d');
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly mixLegs = computed(() => {
    const mix = this.health()?.matchMix;
    if (!mix) return [];
    return [
      this.toMixRow('Going', mix.going),
      this.toMixRow('Return', mix.return),
    ];
  });

  ngOnInit(): void {
    this.load();
    this.loadUnmatched();
  }

  protected onCityChange(event: Event): void {
    this.city.set((event.target as HTMLSelectElement).value);
    this.load();
  }

  protected onPeriodChange(event: Event): void {
    this.period.set((event.target as HTMLSelectElement).value);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.service
      .getHealth(this.city(), this.period())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.health.set(data);
          if (this.cityOptions().length === 0) {
            this.cityOptions.set((data.byCity ?? []).map((row) => row.city).filter(Boolean));
          }
          this.loading.set(false);
        },
        error: () => {
          this.error.set('We could not load matching health right now. The endpoint may not be deployed yet.');
          this.loading.set(false);
        },
      });
  }

  protected variants(row: RaahUnmatchedStop): string {
    return row.variants?.length ? row.variants.join(', ') : '—';
  }

  protected formatRate(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    const percent = value <= 1 ? value * 100 : value;
    return `${percent.toFixed(1)}%`;
  }

  protected formatNumber(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }

  private loadUnmatched(): void {
    this.service
      .getUnmatchedStops()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.unmatchedStops.set(rows ?? []),
        error: () => this.unmatchedStops.set([]),
      });
  }

  private toMixRow(name: string, leg: RaahMatchMixLeg): {
    name: string;
    full: number;
    segment: number;
    fullPercent: number;
    segmentPercent: number;
  } {
    const full = leg?.full ?? 0;
    const segment = leg?.segment ?? 0;
    const total = full + segment;
    return {
      name,
      full,
      segment,
      fullPercent: total ? (full / total) * 100 : 0,
      segmentPercent: total ? (segment / total) * 100 : 0,
    };
  }
}
