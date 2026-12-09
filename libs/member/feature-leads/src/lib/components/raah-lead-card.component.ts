import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RaahLeadListItem, RaahLeadLegSummary } from '@org/shared-models';
import {
  raahCitiesLabel,
  raahCommonDaysLabel,
  raahConnectionAction,
  raahDisplayName,
  raahGapLabel,
  raahInitials,
  raahLegAriaLabel,
  raahLegLabel,
  raahMatchTypeIsMatch,
  raahSharedPointsLine,
} from '../utils/raah-match-display.utils';
import { RaahMatchBadgeComponent } from './raah-match-badge.component';

export type RaahLeadCardMode = 'active' | 'dismissed';

@Component({
  selector: 'app-raah-lead-card',
  standalone: true,
  imports: [RaahMatchBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      [class]="cardClass()"
      [attr.aria-label]="cardLabel()"
    >
      <div class="flex items-start gap-3">
        <span
          class="inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-100"
          aria-hidden="true"
        >
          @if (lead().matchedMember.photoUrl) {
            <img
              [src]="lead().matchedMember.photoUrl"
              [alt]="lead().matchedMember.fullName"
              class="h-full w-full object-cover"
            />
          } @else {
            {{ initials() }}
          }
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                @if (isNew()) {
                  <span
                    class="inline-block h-2 w-2 shrink-0 rounded-full bg-indigo-600"
                    aria-hidden="true"
                  ></span>
                }
                <button
                  type="button"
                  class="min-h-6 truncate text-left text-base font-semibold text-slate-900 hover:text-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  (click)="open.emit()"
                >
                  {{ displayName() }}
                  <span class="sr-only">, open details</span>
                </button>
                @if (isNew()) {
                  <span class="sr-only">New lead</span>
                }
              </div>
              <p class="mt-0.5 text-xs text-slate-500">
                {{ subline() }}
              </p>
            </div>
            @if (mode() === 'dismissed') {
              <span
                class="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
              >
                Dismissed
              </span>
            } @else if (lead().status === 'Requested') {
              <span
                class="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
              >
                Requested
              </span>
            }
          </div>

          <p class="mt-2 text-sm font-medium text-slate-700">
            {{ cities() }}
          </p>

          <div class="mt-3 space-y-2">
            @for (leg of orderedLegs(); track leg.legType) {
              <div
                class="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5"
                [attr.aria-label]="legAria(leg)"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {{ legLabel(leg) }}
                  </span>
                  <app-raah-match-badge
                    [matchType]="leg.matchType"
                    [overrideLabel]="leg.matchLabel"
                  />
                </div>
                @if (isMatch(leg)) {
                  <p class="mt-1 text-sm text-slate-700">{{ sharedLine(leg) }}</p>
                  <p class="mt-0.5 text-xs text-slate-500">
                    {{ days(leg) }}
                    @if (gap(leg)) {
                      <span aria-hidden="true">&middot;</span>
                      {{ gap(leg) }}
                    }
                  </p>
                } @else {
                  <p class="mt-1 text-xs text-slate-500">No match on this leg.</p>
                }
              </div>
            }
          </div>

          @if (action().reason) {
            <p class="mt-3 text-xs font-medium text-amber-700">{{ action().reason }}</p>
          }

          <div class="mt-3 flex flex-wrap items-center gap-2">
            @if (mode() === 'dismissed') {
              <button
                type="button"
                class="inline-flex min-h-10 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                [disabled]="busy() || offline()"
                (click)="undo.emit()"
              >
                Undo
                <span class="sr-only"> dismissal of {{ displayName() }}</span>
              </button>
            } @else {
              <button
                type="button"
                class="inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                [class]="primaryClass()"
                [disabled]="primaryDisabled()"
                (click)="onPrimary()"
              >
                {{ action().label }}
                <span class="sr-only"> for {{ displayName() }}</span>
              </button>
              @if (canDismiss()) {
                <button
                  type="button"
                  class="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                  [disabled]="busy() || offline()"
                  (click)="dismiss.emit()"
                >
                  Not interested
                  <span class="sr-only"> in {{ displayName() }}</span>
                </button>
              }
              <button
                type="button"
                class="ml-auto inline-flex min-h-10 items-center rounded-lg px-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                (click)="open.emit()"
              >
                Details
              </button>
            }
          </div>
        </div>
      </div>
    </article>
  `,
})
export class RaahLeadCardComponent {
  readonly lead = input.required<RaahLeadListItem>();
  readonly mode = input<RaahLeadCardMode>('active');
  readonly busy = input(false);
  readonly offline = input(false);
  readonly showStatus = input(false);

  readonly open = output<void>();
  readonly connect = output<void>();
  readonly dismiss = output<void>();
  readonly undo = output<void>();
  readonly review = output<void>();
  readonly chat = output<void>();

  protected readonly displayName = computed(() => raahDisplayName(this.lead().matchedMember.fullName));
  protected readonly initials = computed(() => raahInitials(this.lead().matchedMember.fullName));
  protected readonly cities = computed(() =>
    raahCitiesLabel(this.lead().cities.startCity, this.lead().cities.endCity),
  );
  protected readonly orderedLegs = computed(() => this.sortLegs(this.lead().legs));
  protected readonly isNew = computed(() => this.mode() === 'active' && this.lead().status === 'New');
  protected readonly canDismiss = computed(
    () => this.mode() === 'active' && (this.lead().status === 'New' || this.lead().status === 'Viewed'),
  );
  protected readonly action = computed(() => raahConnectionAction(this.lead().connection));
  protected readonly primaryDisabled = computed(() => {
    const action = this.action();
    if (this.busy() || this.offline()) return true;
    return action.kind !== 'connect' && action.kind !== 'review';
  });
  protected readonly primaryClass = computed(() => {
    const base = 'text-white';
    return this.action().kind === 'connect'
      ? `${base} bg-indigo-600 hover:bg-indigo-700`
      : `${base} bg-slate-400`;
  });
  protected readonly cardClass = computed(() =>
    this.mode() === 'dismissed'
      ? 'rounded-xl border border-slate-200 bg-slate-50/70 p-4 shadow-sm opacity-90'
      : 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow',
  );
  protected readonly subline = computed(() => {
    const member = this.lead().matchedMember;
    const rating = member.rating;
    const parts: string[] = [];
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
  protected readonly cardLabel = computed(
    () => `Lead ${this.displayName()} — ${this.cities()} — ${this.legsSummary()}`,
  );

  protected legLabel(leg: RaahLeadLegSummary): string {
    return raahLegLabel(leg.legType);
  }

  protected isMatch(leg: RaahLeadLegSummary): boolean {
    return raahMatchTypeIsMatch(leg.matchType);
  }

  protected sharedLine(leg: RaahLeadLegSummary): string {
    return raahSharedPointsLine(leg.sharedPoints);
  }

  protected days(leg: RaahLeadLegSummary): string {
    return raahCommonDaysLabel(leg.commonDays) || 'No common days';
  }

  protected gap(leg: RaahLeadLegSummary): string {
    return raahGapLabel(leg.timeDifferenceMinutes);
  }

  protected legAria(leg: RaahLeadLegSummary): string {
    return raahLegAriaLabel(leg);
  }

  protected onPrimary(): void {
    switch (this.action().kind) {
      case 'connect':
        this.connect.emit();
        break;
      case 'review':
        this.review.emit();
        break;
      case 'chat':
        this.chat.emit();
        break;
      default:
        break;
    }
  }

  private legsSummary(): string {
    return this.orderedLegs()
      .map((leg) => `${raahLegLabel(leg.legType)} ${leg.matchLabel ?? leg.matchType}`)
      .join(', ');
  }

  private sortLegs(legs: RaahLeadLegSummary[]): RaahLeadLegSummary[] {
    return [...legs].sort(
      (a, b) => (a.legType === 'Going' ? 0 : 1) - (b.legType === 'Going' ? 0 : 1),
    );
  }
}
