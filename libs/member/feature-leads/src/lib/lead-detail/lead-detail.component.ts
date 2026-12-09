import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RaahLeadDetail } from '@org/shared-models';
import { RaahLeadService } from '@org/api-services';
import {
  RaahBannerComponent,
  RaahConnectivityService,
  RaahPageHeaderComponent,
} from '@org/member-feature-profile';
import { ToastService } from '@org/ui';
import {
  raahCitiesLabel,
  raahConnectionAction,
  raahDateLabel,
  raahDisplayName,
  raahInitials,
} from '../utils/raah-match-display.utils';
import { RaahRouteCompareComponent } from '../components/raah-route-compare.component';
import { RaahWhyMatchComponent } from '../components/raah-why-match.component';
import { RaahConnectSheetComponent } from '../components/raah-connect-sheet.component';
import { RaahLeadHistoryComponent } from '../components/raah-lead-history.component';

type DetailTab = 'overview' | 'history';

@Component({
  selector: 'app-lead-detail',
  standalone: true,
  imports: [
    RouterLink,
    RaahPageHeaderComponent,
    RaahBannerComponent,
    RaahWhyMatchComponent,
    RaahRouteCompareComponent,
    RaahConnectSheetComponent,
    RaahLeadHistoryComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div [class]="embedded() ? 'w-full' : 'mx-auto w-full max-w-4xl px-4 py-4 sm:px-6'">
      @if (!embedded()) {
        <app-raah-page-header [title]="headerTitle()" backRoute="/leads" />
      } @else if (lead()) {
        <div class="mb-3 flex items-center justify-between gap-2">
          <h2 class="truncate text-lg font-semibold text-slate-900">{{ displayName() }}</h2>
          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
            aria-label="Close details"
            (click)="closed.emit()"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      }

      @if (offline()) {
        <div class="mb-3">
          <app-raah-banner tone="warning" message="No connection. Changes will not be saved." />
        </div>
      }

      @if (error()) {
        <div class="mb-3">
          <app-raah-banner tone="error" [message]="error() ?? ''">
            @if (!withdrawn()) {
              <button
                type="button"
                class="mt-2 inline-flex min-h-9 items-center rounded-lg bg-red-700 px-3 text-xs font-semibold text-white transition hover:bg-red-800"
                (click)="load()"
              >
                Try again
              </button>
            }
          </app-raah-banner>
          @if (withdrawn()) {
            @if (embedded()) {
              <button
                type="button"
                class="mt-3 inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                (click)="closed.emit()"
              >
                Back to leads
              </button>
            } @else {
              <a
                routerLink="/leads"
                class="mt-3 inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Back to leads
              </a>
            }
          }
        </div>
      }

      @if (loading()) {
        <div class="space-y-3" aria-hidden="true">
          <div class="h-32 animate-pulse rounded-xl bg-slate-100"></div>
          <div class="h-56 animate-pulse rounded-xl bg-slate-100"></div>
        </div>
      } @else if (lead(); as data) {
        <div class="space-y-4">
          <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div class="flex items-start gap-3">
              <span
                class="inline-flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-50 text-base font-semibold text-indigo-700 ring-1 ring-indigo-100"
                aria-hidden="true"
              >
                @if (data.matchedMember.photoUrl) {
                  <img
                    [src]="data.matchedMember.photoUrl"
                    [alt]="data.matchedMember.fullName"
                    class="h-full w-full object-cover"
                  />
                } @else {
                  {{ initials() }}
                }
              </span>
              <div class="min-w-0 flex-1">
                <h2 class="truncate text-lg font-semibold text-slate-900">{{ displayName() }}</h2>
                <p class="mt-0.5 text-sm text-slate-600">{{ subline() }}</p>
                <p class="mt-1 text-sm font-medium text-slate-700">{{ cities() }}</p>
                @if (data.matchedMember.memberSince) {
                  <p class="mt-1 text-xs text-slate-500">
                    Member since {{ memberSince() }}
                  </p>
                }
              </div>
            </div>

            <div class="mt-4 flex flex-wrap items-center gap-2">
              @if (data.status === 'Dismissed') {
                <button
                  type="button"
                  class="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                  [disabled]="busy() || offline()"
                  (click)="undo()"
                >
                  Undo dismissal
                </button>
              } @else {
                <button
                  type="button"
                  class="inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold text-white transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                  [class]="primaryClass()"
                  [disabled]="primaryDisabled()"
                  (click)="onPrimary()"
                >
                  {{ action().label }}
                </button>
                @if (data.actions.canDismiss !== false) {
                  <button
                    type="button"
                    class="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                    [disabled]="busy() || offline()"
                    (click)="dismiss()"
                  >
                    Not interested
                  </button>
                }
              }

              <div class="relative ml-auto">
                <button
                  type="button"
                  class="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  aria-label="More actions"
                  [attr.aria-expanded]="menuOpen()"
                  (click)="menuOpen.set(!menuOpen())"
                >
                  <span aria-hidden="true">⋯</span>
                </button>
                @if (menuOpen()) {
                  <div
                    class="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                    role="menu"
                  >
                    <button
                      type="button"
                      class="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100"
                      role="menuitem"
                      (click)="openHistory()"
                    >
                      History
                    </button>
                  </div>
                }
              </div>
            </div>

            @if (action().reason && data.status !== 'Dismissed') {
              <p class="mt-2 text-xs font-medium text-amber-700">{{ action().reason }}</p>
            }
          </section>

          <div class="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="tablist">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="tab() === 'overview'"
              [class]="tabClass('overview')"
              (click)="tab.set('overview')"
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="tab() === 'history'"
              [class]="tabClass('history')"
              (click)="tab.set('history')"
            >
              History
            </button>
          </div>

          @if (tab() === 'overview') {
            <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 class="text-base font-semibold text-slate-900">Why this match</h2>
              <p class="mt-0.5 text-sm text-slate-500">
                Based on shared stops, common days and departure time.
              </p>
              <div class="mt-4">
                <app-raah-why-match
                  [perLeg]="data.whyThisMatch.perLeg"
                  [viewerRole]="data.viewerRole"
                />
              </div>
              @if (data.whyThisMatch.summaryLines.length) {
                <ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
                  @for (line of data.whyThisMatch.summaryLines; track line) {
                    <li>{{ line }}</li>
                  }
                </ul>
              }
            </section>

            <section class="rounded-xl border border-slate-200 bg-white shadow-sm">
              <details class="group" open>
                <summary
                  class="flex cursor-pointer list-none items-center justify-between gap-2 p-4 text-base font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:px-6"
                >
                  Compare routes
                  <span class="text-xs font-medium text-slate-500 group-open:hidden">Show</span>
                  <span class="hidden text-xs font-medium text-slate-500 group-open:inline">Hide</span>
                </summary>
                <div class="border-t border-slate-100 p-4 sm:p-6">
                  <app-raah-route-compare
                    [viewerRoute]="data.viewerRoute"
                    [matchedRoute]="data.matchedRoute"
                    [whyLegs]="data.whyThisMatch.perLeg"
                    viewerName="You"
                    [matchedName]="displayName()"
                  />
                </div>
              </details>
            </section>

            @if (!hasAnyMatch()) {
              <app-raah-banner
                tone="warning"
                message="This lead no longer has a matching leg. It may be withdrawn automatically."
              />
            }
          } @else {
            <section class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <h2 class="mb-4 text-base font-semibold text-slate-900">History</h2>
              <app-raah-lead-history [leadId]="data.leadId" />
            </section>
          }
        </div>
      }
    </div>

    @if (connectOpen() && lead(); as data) {
      <app-raah-connect-sheet
        [leadId]="data.leadId"
        [leadName]="displayName()"
        [offline]="offline()"
        (closed)="connectOpen.set(false)"
        (sent)="onSent()"
        (withdrawn)="onWithdrawn()"
      />
    }
  `,
})
export class LeadDetailComponent {
  private readonly leadService = inject(RaahLeadService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly connectivity = inject(RaahConnectivityService);
  private readonly toast = inject(ToastService);

  readonly leadId = input<number | null>(null);
  readonly embedded = input(false);

  readonly changed = output<void>();
  readonly closed = output<void>();

  protected readonly lead = signal<RaahLeadDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly withdrawn = signal(false);
  protected readonly busy = signal(false);
  protected readonly connectOpen = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly tab = signal<DetailTab>('overview');
  protected readonly offline = this.connectivity.isOnline;
  protected readonly isOffline = computed(() => !this.offline());

  private loadedFor: number | null = null;

  constructor() {
    effect(() => {
      const requested = this.leadId();
      const routeId = Number(this.route.snapshot.paramMap.get('id'));
      const id = requested ?? (Number.isFinite(routeId) ? routeId : null);
      if (id === null || id === this.loadedFor) return;
      this.loadedFor = id;
      this.loadFor(id);
    });
  }

  protected readonly displayName = computed(() => raahDisplayName(this.lead()?.matchedMember.fullName));
  protected readonly initials = computed(() => raahInitials(this.lead()?.matchedMember.fullName));
  protected readonly cities = computed(() =>
    raahCitiesLabel(this.lead()?.cities.startCity, this.lead()?.cities.endCity),
  );
  protected readonly memberSince = computed(() => raahDateLabel(this.lead()?.matchedMember.memberSince));
  protected readonly headerTitle = computed(() =>
    this.lead() ? this.displayName() : 'Match details',
  );
  protected readonly action = computed(() =>
    raahConnectionAction(
      this.lead()?.connection ?? {
        state: 'None',
        canConnect: false,
        daysLeft: null,
        disabledReasonMessage: null,
      },
    ),
  );
  protected readonly primaryDisabled = computed(() => {
    const action = this.action();
    if (this.busy() || this.isOffline()) return true;
    return action.kind !== 'connect' && action.kind !== 'review';
  });
  protected readonly primaryClass = computed(() =>
    this.action().kind === 'connect'
      ? 'bg-indigo-600 hover:bg-indigo-700'
      : 'bg-slate-400',
  );
  protected readonly subline = computed(() => {
    const member = this.lead()?.matchedMember;
    if (!member) return '';
    const parts: string[] = [];
    const rating = member.rating;
    if (rating && !rating.isNewMember && rating.count > 0 && rating.average !== null) {
      parts.push(`★ ${rating.average.toFixed(1)} (${rating.count})`);
    } else {
      parts.push('New member');
    }
    if (member.journeyRole) parts.push(member.journeyRole);
    if (member.vehicle) parts.push(member.vehicle);
    if (member.emailVerifiedBadge) parts.push('Verified');
    return parts.join(' · ');
  });
  protected readonly hasAnyMatch = computed(() =>
    (this.lead()?.whyThisMatch.perLeg ?? []).some(
      (leg) => leg.matchType === 'FullRoute' || leg.matchType === 'UsefulSegment',
    ),
  );

  protected load(): void {
    if (this.loadedFor !== null) {
      this.loadFor(this.loadedFor);
    }
  }

  protected tabClass(tab: DetailTab): string {
    const base =
      'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';
    return this.tab() === tab
      ? `${base} bg-indigo-600 text-white`
      : `${base} text-slate-600 hover:bg-slate-100`;
  }

  protected openHistory(): void {
    this.menuOpen.set(false);
    this.tab.set('history');
  }

  protected onPrimary(): void {
    switch (this.action().kind) {
      case 'connect':
        this.connectOpen.set(true);
        break;
      case 'review':
        this.toast.show('Requests are not available yet.', 'info');
        break;
      case 'chat':
        this.toast.show('Chat is not available yet.', 'info');
        break;
      default:
        break;
    }
  }

  protected dismiss(): void {
    const lead = this.lead();
    if (!lead || this.busy()) return;

    this.busy.set(true);
    this.leadService
      .dismiss(lead.leadId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.toast.show('Lead dismissed.', 'success');
          this.changed.emit();
          if (this.embedded()) {
            this.closed.emit();
          } else {
            this.router.navigateByUrl('/leads');
          }
        },
        error: () => {
          this.busy.set(false);
        },
      });
  }

  protected undo(): void {
    const lead = this.lead();
    if (!lead || this.busy()) return;

    this.busy.set(true);
    this.leadService
      .undoDismiss(lead.leadId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.toast.show('Lead restored.', 'success');
          this.changed.emit();
          if (this.embedded()) {
            this.closed.emit();
          } else {
            this.router.navigateByUrl('/leads');
          }
        },
        error: () => {
          this.busy.set(false);
        },
      });
  }

  protected onSent(): void {
    this.toast.show('Request sent.', 'success');
    this.patchConnection();
    this.changed.emit();
  }

  protected onWithdrawn(): void {
    this.withdrawn.set(true);
    this.lead.set(null);
    this.error.set('This person is no longer available.');
    this.changed.emit();
    this.closed.emit();
  }

  private loadFor(leadId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.withdrawn.set(false);

    this.leadService
      .getLead(leadId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          this.lead.set(detail);
          this.loading.set(false);
          if (this.embedded()) {
            this.changed.emit();
          }
        },
        error: (error: HttpErrorResponse) => {
          const code = this.readCode(error);
          if (code === 'LEAD_WITHDRAWN' || code === 'LEAD_NOT_FOUND') {
            this.withdrawn.set(true);
            this.lead.set(null);
            this.error.set(
              code === 'LEAD_WITHDRAWN'
                ? 'This person is no longer available.'
                : 'This lead is not available.',
            );
            this.changed.emit();
          } else {
            this.error.set('We could not load this lead right now.');
          }
          this.loading.set(false);
        },
      });
  }

  private patchConnection(): void {
    const lead = this.lead();
    if (!lead) return;
    this.lead.set({
      ...lead,
      status: 'Requested',
      actions: { ...lead.actions, canDismiss: false, canConnect: false },
      connection: {
        ...lead.connection,
        state: 'RequestSentPending',
        canConnect: false,
        disabledReasonMessage: null,
      },
    });
  }

  private readCode(error: HttpErrorResponse): string | null {
    const body = error.error as { data?: { code?: string } } | { code?: string } | null;
    if (!body || typeof body !== 'object') return null;
    return (body as { data?: { code?: string } }).data?.code ?? (body as { code?: string }).code ?? null;
  }
}
