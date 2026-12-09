import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RaahLeadWhyMatch } from '@org/shared-models';
import {
  raahCommonDaysLabel,
  raahGapLabel,
  raahLegLabel,
  raahMatchTypeIsMatch,
  raahRoleWording,
  raahSharedPointsLine,
  raahTimeLabel,
  raahTimesLine,
} from '../utils/raah-match-display.utils';
import { RaahMatchBadgeComponent } from './raah-match-badge.component';
import { RaahSharedPointsComponent } from './raah-shared-points.component';

@Component({
  selector: 'app-raah-why-match',
  standalone: true,
  imports: [RaahMatchBadgeComponent, RaahSharedPointsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      @for (leg of orderedLegs(); track leg.legType) {
        <section
          class="rounded-lg border border-slate-200 p-3"
          [attr.aria-label]="legAria(leg)"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
              {{ legLabel(leg) }}
            </h3>
            <app-raah-match-badge
              [matchType]="leg.matchType"
              [overrideLabel]="leg.matchLabel"
            />
          </div>

          @if (isMatch(leg.matchType)) {
            <p class="mt-2 text-sm font-medium text-slate-800">
              {{ wording(leg.matchType) }}
            </p>

            <dl class="mt-3 space-y-2 text-sm">
              <div>
                <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Shared points
                </dt>
                <dd class="mt-1">
                  <app-raah-shared-points [points]="leg.sharedPoints" />
                  <p class="mt-1 text-slate-700">{{ sharedLine(leg) }}</p>
                </dd>
              </div>
              <div>
                <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Common days
                </dt>
                <dd class="mt-0.5 text-slate-700">
                  {{ commonDays(leg) }}
                </dd>
              </div>
              <div>
                <dt class="text-xs font-semibold uppercase tracking-wide text-slate-500">Time</dt>
                <dd class="mt-0.5 text-slate-700">
                  {{ times(leg) }}
                </dd>
              </div>
            </dl>
          } @else {
            <p class="mt-2 text-sm text-slate-500">{{ noMatchLine(leg) }}</p>
          }
        </section>
      }
    </div>

    @if (routeChanged()) {
      <p
        class="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
        role="status"
      >
        Route changed since this match was calculated.
      </p>
    }
  `,
})
export class RaahWhyMatchComponent {
  readonly perLeg = input<RaahLeadWhyMatch[]>([]);
  readonly viewerRole = input<string | null | undefined>(null);
  readonly routeChanged = input(false);

  protected readonly orderedLegs = computed(() => {
    const legs = [...this.perLeg()];
    return legs.sort((a, b) => (a.legType === 'Going' ? -1 : 1) - (b.legType === 'Going' ? -1 : 1));
  });

  protected legLabel(leg: RaahLeadWhyMatch): string {
    return raahLegLabel(leg.legType);
  }

  protected isMatch(matchType: string): boolean {
    return raahMatchTypeIsMatch(matchType);
  }

  protected wording(matchType: string): string {
    return raahRoleWording(matchType, this.viewerRole());
  }

  protected sharedLine(leg: RaahLeadWhyMatch): string {
    if (leg.summaryLine) return leg.summaryLine;
    return raahSharedPointsLine(leg.sharedPoints);
  }

  protected commonDays(leg: RaahLeadWhyMatch): string {
    return raahCommonDaysLabel(leg.commonDays) || 'No common days';
  }

  protected times(leg: RaahLeadWhyMatch): string {
    const line = raahTimesLine(leg);
    if (line) return line;
    const viewer = raahTimeLabel(leg.viewerDepartureTime);
    return viewer ? `${viewer}, ${raahGapLabel(leg.timeDifferenceMinutes)}` : 'Not entered';
  }

  protected noMatchLine(leg: RaahLeadWhyMatch): string {
    return leg.summaryLine ?? 'No match on this leg.';
  }

  protected legAria(leg: RaahLeadWhyMatch): string {
    if (!raahMatchTypeIsMatch(leg.matchType)) {
      return `${raahLegLabel(leg.legType)}: no match`;
    }
    return `${raahLegLabel(leg.legType)}: ${raahSharedPointsLine(leg.sharedPoints)}; ${raahCommonDaysLabel(leg.commonDays)}; ${raahGapLabel(leg.timeDifferenceMinutes)}`;
  }
}
