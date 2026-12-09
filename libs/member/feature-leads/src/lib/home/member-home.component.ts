import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { RaahLeadListItem, RaahNewLeadsBlock } from '@org/shared-models';
import { RaahLeadService } from '@org/api-services';
import { RaahPageHeaderComponent } from '@org/member-feature-profile';
import { RaahNewLeadsBlockComponent } from '../components/raah-new-leads-block.component';

const PREVIEW_LIMIT = 3;

@Component({
  selector: 'app-member-home',
  standalone: true,
  imports: [RouterLink, RaahPageHeaderComponent, RaahNewLeadsBlockComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
      <app-raah-page-header title="Home" subtitle="Your matches and route at a glance" />

      <div class="grid gap-4 lg:grid-cols-3">
        <div class="lg:col-span-2">
          <app-raah-new-leads-block
            [block]="block()"
            [loading]="loading()"
            [error]="error()"
            (retry)="load()"
          />
        </div>

        <div class="space-y-4">
          <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 class="text-base font-semibold text-slate-900">Your route</h2>
            <p class="mt-1 text-sm text-slate-600">
              Matches are recalculated whenever you change your route, days or time.
            </p>
            <div class="mt-3 flex flex-col gap-2">
              <a
                routerLink="/route"
                class="inline-flex min-h-10 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                View my route
              </a>
              <a
                routerLink="/route/edit"
                class="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Edit route
              </a>
            </div>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 class="text-base font-semibold text-slate-900">Your profile</h2>
            <p class="mt-1 text-sm text-slate-600">
              A complete profile helps the right people recognise you.
            </p>
            <a
              routerLink="/me"
              class="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Open my profile
            </a>
          </section>

          <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 class="text-base font-semibold text-slate-900">Settled matches</h2>
            <p class="mt-1 text-sm text-slate-600">
              Leads you dismissed are kept so you can change your mind.
            </p>
            <a
              routerLink="/leads/dismissed"
              class="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              View dismissed
            </a>
          </section>
        </div>
      </div>
    </div>
  `,
})
export class MemberHomeComponent implements OnInit {
  private readonly leadService = inject(RaahLeadService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly block = signal<RaahNewLeadsBlock | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.leadService
      .getLeads({ limit: PREVIEW_LIMIT })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.block.set(this.toBlock(response.items, response.meta?.roleHeading ?? null));
          this.loading.set(false);
        },
        error: () => {
          this.error.set('We could not load your new matches right now.');
          this.loading.set(false);
        },
      });
  }

  private toBlock(items: RaahLeadListItem[], heading: string | null): RaahNewLeadsBlock {
    const going = items.filter((item) => this.legMatch(item, 'Going')).length;
    const ret = items.filter((item) => this.legMatch(item, 'Return')).length;

    return {
      total: items.length,
      going,
      ret,
      heading: heading?.trim() || 'New matches for you',
      top: items.slice(0, PREVIEW_LIMIT).map((item) => ({
        leadId: item.leadId,
        fullName: item.matchedMember.fullName,
        goingMatchType: this.legType(item, 'Going'),
        returnMatchType: this.legType(item, 'Return'),
      })),
    };
  }

  private legMatch(item: RaahLeadListItem, legType: 'Going' | 'Return'): boolean {
    const leg = item.legs.find((entry) => entry.legType === legType);
    return leg?.matchType === 'FullRoute' || leg?.matchType === 'UsefulSegment';
  }

  private legType(item: RaahLeadListItem, legType: 'Going' | 'Return'): string {
    return item.legs.find((entry) => entry.legType === legType)?.matchType ?? 'None';
  }
}
