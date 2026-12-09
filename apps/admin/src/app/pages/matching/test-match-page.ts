import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  RaahSampleLegInput,
  RaahTestMatchLeg,
  RaahTestMatchResult,
} from '@org/shared-models';
import { RaahMatchingAdminService } from '@org/api-services';

interface LegForm {
  startCity: string;
  endCity: string;
  pointsText: string;
  days: string[];
  departureTime: string;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const SAMPLE_SAATHI: LegForm = {
  startCity: 'Ahmedabad',
  endCity: 'Surat',
  pointsText: 'Ahmedabad\nNadiad\nVadodara\nSurat',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  departureTime: '08:00',
};

const SAMPLE_RAAHI: LegForm = {
  startCity: 'Ahmedabad',
  endCity: 'Surat',
  pointsText: 'Ahmedabad\nVadodara\nSurat',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  departureTime: '08:10',
};

@Component({
  selector: 'app-test-match',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">Test match</h1>
          <p class="mt-1 text-sm text-slate-600">
            Try two sample routes against the current saved rules. Nothing is saved or sent to members.
          </p>
        </div>
        <a
          routerLink="/config"
          class="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Back to configuration
        </a>
      </div>

      <div class="mt-6 grid gap-4 lg:grid-cols-2">
        @for (side of sides; track side.key) {
          <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-base font-semibold text-slate-900">{{ side.label }}</h2>
              <button
                type="button"
                class="text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                (click)="resetSide(side.key)"
              >
                Reset sample
              </button>
            </div>

            @let form = formFor(side.key);
            <div class="mt-3 space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <label class="block text-sm">
                  <span class="font-medium text-slate-700">Start city</span>
                  <input
                    type="text"
                    class="mt-1 w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    [value]="form.startCity"
                    (input)="update(side.key, 'startCity', $event)"
                  />
                </label>
                <label class="block text-sm">
                  <span class="font-medium text-slate-700">End city</span>
                  <input
                    type="text"
                    class="mt-1 w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    [value]="form.endCity"
                    (input)="update(side.key, 'endCity', $event)"
                  />
                </label>
              </div>

              <label class="block text-sm">
                <span class="font-medium text-slate-700">Stops, in order (one per line)</span>
                <textarea
                  rows="4"
                  class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  [value]="form.pointsText"
                  (input)="update(side.key, 'pointsText', $event)"
                ></textarea>
              </label>

              <div>
                <p class="text-sm font-medium text-slate-700">Days</p>
                <div class="mt-1 flex flex-wrap gap-1.5">
                  @for (day of days; track day) {
                    <label
                      class="inline-flex cursor-pointer items-center rounded-full border px-2.5 py-1 text-xs font-semibold transition"
                      [class]="form.days.includes(day) ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-600'"
                    >
                      <input
                        type="checkbox"
                        class="sr-only"
                        [checked]="form.days.includes(day)"
                        (change)="toggleDay(side.key, day)"
                      />
                      {{ day }}
                    </label>
                  }
                </div>
              </div>

              <label class="block text-sm">
                <span class="font-medium text-slate-700">Departure time</span>
                <input
                  type="time"
                  class="mt-1 w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  [value]="form.departureTime"
                  (input)="update(side.key, 'departureTime', $event)"
                />
              </label>
            </div>
          </section>
        }
      </div>

      @if (validationError(); as message) {
        <p class="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
          {{ message }}
        </p>
      }
      @if (error()) {
        <p class="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {{ error() }}
        </p>
      }

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
          [disabled]="running() || validationError() !== null"
          (click)="run()"
        >
          {{ running() ? 'Testing…' : 'Run test' }}
        </button>
        <button
          type="button"
          class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          (click)="clearResult()"
        >
          Clear result
        </button>
      </div>

      @if (result(); as data) {
        <section class="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-semibold text-slate-900">Result</h2>
            <span
              class="rounded-full px-3 py-1 text-xs font-semibold"
              [class]="data.eligible ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'"
            >
              {{ data.eligible ? data.result : 'Not eligible' }}
            </span>
          </div>

          <h3 class="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Eligibility</h3>
          <ul class="mt-2 space-y-1.5">
            @for (check of data.eligibilityChecks; track check.code) {
              <li class="flex items-start gap-2 text-sm">
                <span
                  class="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  [class]="check.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'"
                  aria-hidden="true"
                >
                  {{ check.passed ? '✓' : '✕' }}
                </span>
                <span>
                  <span class="font-medium text-slate-800">{{ check.label }}</span>
                  <span class="sr-only">{{ check.passed ? 'passed' : 'failed' }}</span>
                  @if (check.detail) {
                    <span class="text-slate-500"> — {{ check.detail }}</span>
                  }
                </span>
              </li>
            }
          </ul>

          <div class="mt-5 space-y-4">
            @for (leg of data.legs; track leg.legType) {
              <section class="rounded-lg border border-slate-200 p-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
                    {{ leg.legType }}
                  </h3>
                  <span
                    class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    [class]="leg.passed ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'"
                  >
                    {{ legLabel(leg) }}
                  </span>
                </div>

                <ul class="mt-2 space-y-1.5">
                  @for (check of leg.checks; track check.code) {
                    <li class="flex items-start gap-2 text-sm">
                      <span
                        class="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                        [class]="check.passed ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'"
                        aria-hidden="true"
                      >
                        {{ check.passed ? '✓' : '•' }}
                      </span>
                      <span>
                        <span class="font-medium text-slate-800">{{ check.label }}</span>
                        <span class="sr-only">{{ check.passed ? 'passed' : 'not met' }}</span>
                        @if (check.detail) {
                          <span class="text-slate-500"> — {{ check.detail }}</span>
                        }
                      </span>
                    </li>
                  }
                </ul>

                @if (leg.pointPairs.length) {
                  <div class="mt-3 overflow-x-auto">
                    <table class="min-w-full text-left text-xs">
                      <thead class="uppercase tracking-wide text-slate-500">
                        <tr>
                          <th class="py-1.5 pr-3 font-semibold">Saathi stop</th>
                          <th class="py-1.5 pr-3 font-semibold">Raahi stop</th>
                          <th class="py-1.5 font-semibold">Similarity</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-slate-100">
                        @for (pair of leg.pointPairs; track pair.forOrder) {
                          <tr>
                            <td class="py-1.5 pr-3 text-slate-700">{{ pair.forOrder }}. {{ pair.forName }}</td>
                            <td class="py-1.5 pr-3 text-slate-700">{{ pair.matchedOrder }}. {{ pair.matchedName }}</td>
                            <td class="py-1.5 text-slate-600">{{ similarity(pair.similarity) }}</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </section>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class TestMatchPage {
  private readonly service = inject(RaahMatchingAdminService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sides = [
    { key: 'saathi' as const, label: 'Saathi' },
    { key: 'raahi' as const, label: 'Raahi' },
  ];
  protected readonly days = DAYS;

  protected readonly saathi = signal<LegForm>({ ...SAMPLE_SAATHI, days: [...SAMPLE_SAATHI.days] });
  protected readonly raahi = signal<LegForm>({ ...SAMPLE_RAAHI, days: [...SAMPLE_RAAHI.days] });
  protected readonly running = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<RaahTestMatchResult | null>(null);

  protected readonly validationError = computed(() => {
    for (const side of this.sides) {
      const form = side.key === 'saathi' ? this.saathi() : this.raahi();
      const points = this.points(form);
      if (!form.startCity.trim() || !form.endCity.trim()) {
        return `${side.label}: start and end city are required.`;
      }
      if (points.length < 2) {
        return `${side.label}: enter at least two stops.`;
      }
      if (!form.days.length) {
        return `${side.label}: choose at least one day.`;
      }
      if (!form.departureTime) {
        return `${side.label}: choose a departure time.`;
      }
    }
    return null;
  });

  protected formFor(key: 'saathi' | 'raahi'): LegForm {
    return key === 'saathi' ? this.saathi() : this.raahi();
  }

  protected resetSide(key: 'saathi' | 'raahi'): void {
    if (key === 'saathi') {
      this.saathi.set({ ...SAMPLE_SAATHI, days: [...SAMPLE_SAATHI.days] });
    } else {
      this.raahi.set({ ...SAMPLE_RAAHI, days: [...SAMPLE_RAAHI.days] });
    }
  }

  protected update(
    key: 'saathi' | 'raahi',
    field: 'startCity' | 'endCity' | 'pointsText' | 'departureTime',
    event: Event,
  ): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.patch(key, { [field]: target.value });
  }

  protected toggleDay(key: 'saathi' | 'raahi', day: string): void {
    const form = this.formFor(key);
    const days = form.days.includes(day)
      ? form.days.filter((value) => value !== day)
      : [...form.days, day];
    this.patch(key, { days });
  }

  protected run(): void {
    if (this.running() || this.validationError()) return;

    this.running.set(true);
    this.error.set(null);
    this.result.set(null);

    this.service
      .testMatch({ saathi: this.toInput(this.saathi()), raahi: this.toInput(this.raahi()) })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.running.set(false);
        },
        error: () => {
          this.error.set('We could not run the test. The endpoint may not be deployed yet.');
          this.running.set(false);
        },
      });
  }

  protected clearResult(): void {
    this.result.set(null);
    this.error.set(null);
  }

  protected legLabel(leg: RaahTestMatchLeg): string {
    if (!leg.passed) return 'No match';
    if (leg.classification === 'FullRoute') return 'Full Route';
    if (leg.classification === 'UsefulSegment') return 'Useful Segment';
    return leg.classification ?? 'Match';
  }

  protected similarity(value: number): string {
    const percent = value <= 1 ? value * 100 : value;
    return `${percent.toFixed(0)}%`;
  }

  private patch(key: 'saathi' | 'raahi', partial: Partial<LegForm>): void {
    if (key === 'saathi') {
      this.saathi.update((current) => ({ ...current, ...partial }));
    } else {
      this.raahi.update((current) => ({ ...current, ...partial }));
    }
  }

  private toInput(form: LegForm): RaahSampleLegInput {
    return {
      startCity: form.startCity.trim(),
      endCity: form.endCity.trim(),
      points: this.points(form),
      days: DAYS.filter((day) => form.days.includes(day)),
      departureTime: form.departureTime,
    };
  }

  private points(form: LegForm): string[] {
    return form.pointsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
}
