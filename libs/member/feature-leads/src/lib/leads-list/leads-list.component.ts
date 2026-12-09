import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  RaahGenderFilter,
  RaahLeadListItem,
  RaahLeadListMeta,
  RaahLegFilter,
} from '@org/shared-models';
import { RaahLeadService } from '@org/api-services';
import {
  RaahBannerComponent,
  RaahConnectivityService,
  RaahPageHeaderComponent,
} from '@org/member-feature-profile';
import { ToastService } from '@org/ui';
import { RaahLeadCardComponent } from '../components/raah-lead-card.component';
import { RaahConnectSheetComponent } from '../components/raah-connect-sheet.component';
import { LeadDetailComponent } from '../lead-detail/lead-detail.component';
import { raahDateLabel, raahDisplayName } from '../utils/raah-match-display.utils';

type LeadsMode = 'active' | 'dismissed';
type LeadsSegment = 'leads' | 'requests' | 'dismissed';

const FALLBACK_META: RaahLeadListMeta = {
  roleHeading: null,
  totalAvailable: 0,
  totalFiltered: 0,
  shown: 0,
  pageSize: 20,
  hasMore: false,
  nextCursor: null,
  filters: { legEnabled: true, genderEnabled: true },
  applied: { leg: null, gender: null },
  memberRestricted: false,
  restrictedUntil: null,
};

@Component({
  selector: 'app-leads-list',
  standalone: true,
  imports: [
    RouterLink,
    RaahPageHeaderComponent,
    RaahBannerComponent,
    RaahLeadCardComponent,
    RaahConnectSheetComponent,
    LeadDetailComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
      <app-raah-page-header [title]="title()" [subtitle]="subtitle()" backRoute="/home" />

      <div
        class="mb-4 flex overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-sm"
        role="tablist"
        aria-label="Leads sections"
      >
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="segment() === 'leads'"
          [class]="segmentClass('leads')"
          (click)="goToSegment('leads')"
        >
          Leads
          @if (mode() === 'active' && meta()?.totalAvailable) {
            <span class="ml-1 text-xs font-normal">({{ meta()?.totalAvailable }})</span>
          }
        </button>
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="segment() === 'requests'"
          [class]="segmentClass('requests')"
          (click)="goToSegment('requests')"
        >
          Requests
        </button>
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="segment() === 'dismissed'"
          [class]="segmentClass('dismissed')"
          (click)="goToSegment('dismissed')"
        >
          Dismissed
        </button>
      </div>

      @if (segment() === 'requests') {
        <section class="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-sm">
          <h2 class="text-lg font-semibold text-slate-900">Requests are not available yet</h2>
          <p class="mt-1 text-sm text-slate-600">
            When Requests opens you will see incoming and sent requests here.
          </p>
          <button
            type="button"
            class="mt-3 inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            (click)="goToSegment('leads')"
          >
            Back to leads
          </button>
        </section>
      } @else {
        @if (isOffline()) {
          <div class="mb-3">
            <app-raah-banner tone="warning" message="No connection. Changes will not be saved." />
          </div>
        }

        @if (mode() === 'active' && meta()?.memberRestricted) {
          <div class="mb-3">
            <app-raah-banner tone="warning" [message]="restrictedMessage()" />
          </div>
        }

        @if (error()) {
          <div class="mb-3">
            <app-raah-banner tone="error" [message]="error() ?? ''">
              <button
                type="button"
                class="mt-2 inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white transition hover:bg-red-800"
                (click)="load(true)"
              >
                Retry
              </button>
            </app-raah-banner>
          </div>
        }

        @if (sourceMode() === 'active') {
          <div class="mb-4 flex flex-wrap items-end gap-2">
            @if (meta()?.filters?.legEnabled) {
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wide text-slate-500" for="leg-filter">
                  Leg
                </label>
                <select
                  id="leg-filter"
                  class="mt-1 min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  [value]="leg()"
                  (change)="onLegChange($event)"
                >
                  <option value="any">Any</option>
                  <option value="going">Going</option>
                  <option value="return">Return</option>
                </select>
              </div>
            }

            @if (meta()?.filters?.genderEnabled) {
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wide text-slate-500" for="gender-filter">
                  Gender
                </label>
                <select
                  id="gender-filter"
                  class="mt-1 min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  [value]="gender()"
                  (change)="onGenderChange($event)"
                >
                  <option value="any">Any</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            }

            @if (hasActiveFilter()) {
              <button
                type="button"
                class="min-h-10 rounded-lg px-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                (click)="clearFilters()"
              >
                Clear
              </button>
            }

            @if (meta(); as data) {
              <span class="ml-auto text-xs text-slate-500" aria-live="polite">
                {{ countLabel(data) }}
              </span>
            }
          </div>
        }

        <div class="lg:grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div>
            @if (loading()) {
              <div class="space-y-3" aria-hidden="true">
                <div class="h-40 animate-pulse rounded-xl bg-slate-100"></div>
                <div class="h-40 animate-pulse rounded-xl bg-slate-100"></div>
              </div>
            } @else if (filteredEmpty()) {
              <section class="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-sm">
                <h2 class="text-lg font-semibold text-slate-900">No leads match these filters.</h2>
                <button
                  type="button"
                  class="mt-3 inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  (click)="clearFilters()"
                >
                  Clear filters
                </button>
              </section>
            } @else if (items().length === 0 && !error()) {
              @if (sourceMode() === 'dismissed') {
                <section class="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-sm">
                  <h2 class="text-lg font-semibold text-slate-900">Leads you dismiss appear here.</h2>
                  <p class="mt-1 text-sm text-slate-600">
                    You can restore a dismissed lead at any time.
                  </p>
                  <a
                    routerLink="/leads"
                    class="mt-3 inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Go to Leads
                  </a>
                </section>
              } @else {
                <section class="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-sm">
                  <h2 class="text-lg font-semibold text-slate-900">No relevant person found yet.</h2>
                  <p class="mt-1 text-sm text-slate-600">
                    We will tell you when someone matches. You can add a Return leg or check your
                    points and times.
                  </p>
                  <div class="mt-3 flex flex-col justify-center gap-2 sm:flex-row">
                    <a
                      routerLink="/route"
                      class="inline-flex min-h-10 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Activate your route
                    </a>
                    <a
                      routerLink="/route/edit"
                      class="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Edit route
                    </a>
                    <a
                      routerLink="/route/edit"
                      class="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Add Return leg
                    </a>
                  </div>
                </section>
              }
            } @else {
              <div class="space-y-3" [attr.aria-busy]="refreshing()">
                @for (lead of items(); track lead.leadId) {
                  <app-raah-lead-card
                    [lead]="lead"
                    [mode]="sourceMode()"
                    [busy]="busyId() === lead.leadId"
                    [offline]="isOffline()"
                    [class.ring-2]="selectedId() === lead.leadId"
                    [class.ring-indigo-200]="selectedId() === lead.leadId"
                    (open)="openLead(lead)"
                    (connect)="openConnect(lead)"
                    (dismiss)="dismissLead(lead)"
                    (undo)="undoLead(lead)"
                    (review)="onReviewUnavailable()"
                    (chat)="onChatUnavailable()"
                  />
                }
              </div>

              @if (meta()?.hasMore) {
                <div class="mt-4 text-center">
                  <button
                    type="button"
                    class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                    [disabled]="loadingMore()"
                    (click)="loadMore()"
                  >
                    {{ loadingMore() ? 'Loading…' : 'Show more' }}
                  </button>
                </div>
              }
            }
          </div>

          <div class="hidden lg:block">
            @if (selectedId() && sourceMode() === 'active') {
              <section class="sticky top-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <app-lead-detail
                  [leadId]="selectedId()"
                  [embedded]="true"
                  (changed)="onEmbeddedChanged()"
                  (closed)="selectedId.set(null)"
                />
              </section>
            } @else {
              <section class="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p class="text-sm font-medium text-slate-700">Select a lead to see the details</p>
                <p class="mt-1 text-sm text-slate-500">
                  Route comparison and why this match will appear here.
                </p>
              </section>
            }
          </div>
        </div>
      }
    </div>

    @if (connectLead(); as target) {
      <app-raah-connect-sheet
        [leadId]="target.leadId"
        [leadName]="displayName(target)"
        [offline]="isOffline()"
        (closed)="connectLead.set(null)"
        (sent)="onRequestSent(target)"
        (withdrawn)="onWithdrawn(target)"
      />
    }
  `,
})
export class LeadsListComponent implements OnInit {
  private readonly leadService = inject(RaahLeadService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly connectivity = inject(RaahConnectivityService);
  private readonly toast = inject(ToastService);

  protected readonly mode = signal<LeadsMode>(
    this.route.snapshot.data['mode'] === 'dismissed' ? 'dismissed' : 'active',
  );
  protected readonly segment = signal<LeadsSegment>(this.mode() === 'dismissed' ? 'dismissed' : 'leads');
  protected readonly items = signal<RaahLeadListItem[]>([]);
  protected readonly meta = signal<RaahLeadListMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly refreshing = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly leg = signal<RaahLegFilter>('any');
  protected readonly gender = signal<RaahGenderFilter>('any');
  protected readonly busyId = signal<number | null>(null);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly connectLead = signal<RaahLeadListItem | null>(null);
  protected readonly isDesktop = signal(this.matchesDesktop());
  protected readonly offline = this.connectivity.isOnline;
  protected readonly isOffline = computed(() => !this.offline());

  protected readonly sourceMode = computed<LeadsMode>(() =>
    this.segment() === 'dismissed' ? 'dismissed' : 'active',
  );
  protected readonly title = computed(() =>
    this.sourceMode() === 'dismissed' ? 'Dismissed leads' : this.heading(),
  );
  protected readonly subtitle = computed(() =>
    this.sourceMode() === 'dismissed'
      ? 'Leads you set aside'
      : 'People whose route overlaps yours',
  );
  protected readonly hasActiveFilter = computed(
    () => this.leg() !== 'any' || this.gender() !== 'any',
  );
  protected readonly filteredEmpty = computed(
    () => this.hasActiveFilter() && !this.loading() && this.items().length === 0,
  );
  protected readonly restrictedMessage = computed(() => {
    const until = this.meta()?.restrictedUntil;
    return until
      ? `You cannot send new requests until ${raahDateLabel(until)}.`
      : 'You cannot send new requests right now.';
  });

  private readonly focusHandler = () => this.refreshSilently();
  private readonly visibilityHandler = () => {
    if (document.visibilityState === 'visible') this.refreshSilently();
  };
  private readonly mediaQuery =
    typeof window === 'undefined' ? null : window.matchMedia('(min-width: 1024px)');
  private readonly mediaHandler = (event: MediaQueryListEvent) => this.isDesktop.set(event.matches);

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', this.focusHandler);
      document.addEventListener('visibilitychange', this.visibilityHandler);
      this.mediaQuery?.addEventListener('change', this.mediaHandler);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('focus', this.focusHandler);
        document.removeEventListener('visibilitychange', this.visibilityHandler);
        this.mediaQuery?.removeEventListener('change', this.mediaHandler);
      });
    }
  }

  ngOnInit(): void {
    this.load(true);
  }

  @HostListener('document:keydown.escape')
  protected handleEscape(): void {
    this.connectLead.set(null);
  }

  protected heading(): string {
    return this.meta()?.roleHeading?.trim() || 'New matches for you';
  }

  protected countLabel(meta: RaahLeadListMeta): string {
    if (this.hasActiveFilter()) {
      return `${meta.totalFiltered} of ${meta.totalAvailable} shown`;
    }
    return `${meta.totalFiltered} found`;
  }

  protected segmentClass(segment: LeadsSegment): string {
    const base =
      'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';
    return this.segment() === segment
      ? `${base} bg-indigo-600 text-white`
      : `${base} text-slate-600 hover:bg-slate-100`;
  }

  protected goToSegment(segment: LeadsSegment): void {
    if (segment === this.segment()) return;

    if (segment === 'dismissed') {
      this.segment.set('dismissed');
      this.mode.set('dismissed');
      this.router.navigateByUrl('/leads/dismissed');
      return;
    }

    if (this.mode() === 'dismissed') {
      this.mode.set('active');
      this.segment.set('leads');
      this.router.navigateByUrl('/leads');
      return;
    }

    this.segment.set(segment);
  }

  protected onLegChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as RaahLegFilter;
    this.leg.set(value);
    this.load(true);
  }

  protected onGenderChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as RaahGenderFilter;
    this.gender.set(value);
    this.load(true);
  }

  protected clearFilters(): void {
    this.leg.set('any');
    this.gender.set('any');
    this.load(true);
  }

  protected displayName(lead: RaahLeadListItem): string {
    return raahDisplayName(lead.matchedMember.fullName);
  }

  protected openLead(lead: RaahLeadListItem): void {
    if (this.isDesktop() && this.sourceMode() === 'active') {
      this.selectedId.set(lead.leadId);
      return;
    }
    this.router.navigate(['/leads', lead.leadId]);
  }

  protected openConnect(lead: RaahLeadListItem): void {
    if (this.isOffline()) return;
    this.connectLead.set(lead);
  }

  protected dismissLead(lead: RaahLeadListItem): void {
    if (this.busyId() || this.isOffline()) return;

    this.busyId.set(lead.leadId);
    this.leadService
      .dismiss(lead.leadId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.items.update((items) => items.filter((item) => item.leadId !== lead.leadId));
          if (this.selectedId() === lead.leadId) this.selectedId.set(null);
          this.meta.update((meta) =>
            meta
              ? {
                  ...meta,
                  totalAvailable: Math.max(0, meta.totalAvailable - 1),
                  totalFiltered: Math.max(0, meta.totalFiltered - 1),
                }
              : meta,
          );
          this.toast.show('Lead dismissed.', 'success');
        },
        error: (error: HttpErrorResponse) => {
          this.busyId.set(null);
          if (this.isWithdrawnError(error)) {
            this.removeLead(lead.leadId);
            this.toast.show('This person is no longer available.', 'info');
          }
        },
      });
  }

  protected undoLead(lead: RaahLeadListItem): void {
    if (this.busyId() || this.isOffline()) return;

    this.busyId.set(lead.leadId);
    this.leadService
      .undoDismiss(lead.leadId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.items.update((items) => items.filter((item) => item.leadId !== lead.leadId));
          this.toast.show('Lead restored.', 'success');
        },
        error: (error: HttpErrorResponse) => {
          this.busyId.set(null);
          if (this.isWithdrawnError(error)) {
            this.removeLead(lead.leadId);
          }
        },
      });
  }

  protected onRequestSent(lead: RaahLeadListItem): void {
    this.connectLead.set(null);
    this.items.update((items) =>
      items.map((item) =>
        item.leadId === lead.leadId
          ? {
              ...item,
              status: 'Requested',
              connection: {
                ...item.connection,
                state: 'RequestSentPending',
                canConnect: false,
                disabledReasonMessage: null,
              },
            }
          : item,
      ),
    );
    this.toast.show('Request sent.', 'success');
  }

  protected onWithdrawn(lead: RaahLeadListItem): void {
    this.connectLead.set(null);
    this.removeLead(lead.leadId);
    this.toast.show('This person is no longer available.', 'info');
  }

  protected onReviewUnavailable(): void {
    this.toast.show('Requests are not available yet.', 'info');
  }

  protected onChatUnavailable(): void {
    this.toast.show('Chat is not available yet.', 'info');
  }

  protected onEmbeddedChanged(): void {
    this.refreshSilently();
  }

  protected load(reset: boolean, silent = false): void {
    if (reset) {
      if (!silent) {
        this.loading.set(true);
      } else {
        this.refreshing.set(true);
      }
      this.error.set(null);
      if (!silent) this.meta.set(null);
    } else {
      this.loadingMore.set(true);
    }

    const request =
      this.sourceMode() === 'dismissed'
        ? this.leadService.getDismissed(reset ? null : this.meta()?.nextCursor ?? null)
        : this.leadService.getLeads({
            leg: this.leg(),
            gender: this.gender(),
            cursor: reset ? undefined : this.meta()?.nextCursor ?? undefined,
          });

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        const nextItems = reset ? response.items : [...this.items(), ...response.items];
        this.items.set(nextItems);
        this.meta.set(response.meta ?? FALLBACK_META);
        this.loading.set(false);
        this.loadingMore.set(false);
        this.refreshing.set(false);
      },
      error: () => {
        this.error.set('We could not load your matches right now.');
        if (reset && !silent) this.items.set([]);
        this.loading.set(false);
        this.loadingMore.set(false);
        this.refreshing.set(false);
      },
    });
  }

  protected loadMore(): void {
    if (this.loadingMore() || !this.meta()?.hasMore) return;
    this.load(false);
  }

  private refreshSilently(): void {
    if (this.loading() || this.loadingMore()) return;
    this.load(true, true);
  }

  private removeLead(leadId: number): void {
    this.items.update((items) => items.filter((item) => item.leadId !== leadId));
    this.meta.update((meta) =>
      meta
        ? {
            ...meta,
            totalAvailable: Math.max(0, meta.totalAvailable - 1),
            totalFiltered: Math.max(0, meta.totalFiltered - 1),
          }
        : meta,
    );
    if (this.selectedId() === leadId) this.selectedId.set(null);
  }

  private isWithdrawnError(error: HttpErrorResponse): boolean {
    const body = error.error as { data?: { code?: string } } | { code?: string } | null;
    const code =
      (body && typeof body === 'object' && (body as { data?: { code?: string } }).data?.code) ??
      (body && typeof body === 'object' ? (body as { code?: string }).code : null);
    return code === 'LEAD_WITHDRAWN' || code === 'LEAD_NOT_FOUND';
  }

  private matchesDesktop(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
  }
}
