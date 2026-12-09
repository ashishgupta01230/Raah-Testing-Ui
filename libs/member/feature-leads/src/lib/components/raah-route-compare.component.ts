import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  RaahLeadWhyMatch,
  RaahPublicLeg,
  RaahPublicRouteSummary,
} from '@org/shared-models';
import { raahLegLabel, raahMatchesShared, raahPublicPoints } from '../utils/raah-match-display.utils';

interface CompareRow {
  position: number;
  viewerName: string | null;
  viewerShared: boolean;
  matchedName: string | null;
  matchedShared: boolean;
}

interface CompareLeg {
  legType: string;
  viewer: RaahPublicLeg | null;
  matched: RaahPublicLeg | null;
  rows: CompareRow[];
  hasData: boolean;
}

@Component({
  selector: 'app-raah-route-compare',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-5">
      @for (leg of compareLegs(); track leg.legType) {
        <section>
          <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
            {{ legLabel(leg.legType) }}
          </h3>

          @if (leg.hasData) {
            <div class="mt-2 grid grid-cols-2 gap-2 sm:gap-4">
              <p class="text-xs font-semibold text-slate-700">{{ viewerName() }}</p>
              <p class="text-xs font-semibold text-slate-700">{{ matchedName() }}</p>
              @for (row of leg.rows; track row.position) {
                <div
                  class="flex items-start gap-2 rounded-lg px-1 py-1"
                  [class.bg-green-50]="row.viewerShared"
                >
                  <span
                    class="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                    [class]="row.viewerShared ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600'"
                    aria-hidden="true"
                  >
                    {{ row.position }}
                  </span>
                  <span class="min-w-0 flex-1 text-sm" [class.text-slate-900]="row.viewerShared" [class.text-slate-500]="!row.viewerShared">
                    {{ row.viewerName ?? '—' }}
                    @if (row.viewerShared) {
                      <span class="sr-only">(shared point)</span>
                    }
                  </span>
                </div>
                <div
                  class="flex items-start gap-2 rounded-lg px-1 py-1"
                  [class.bg-green-50]="row.matchedShared"
                >
                  <span
                    class="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
                    [class]="row.matchedShared ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600'"
                    aria-hidden="true"
                  >
                    {{ row.position }}
                  </span>
                  <span class="min-w-0 flex-1 text-sm" [class.text-slate-900]="row.matchedShared" [class.text-slate-500]="!row.matchedShared">
                    {{ row.matchedName ?? '—' }}
                    @if (row.matchedShared) {
                      <span class="sr-only">(shared point)</span>
                    }
                  </span>
                </div>
              }
            </div>
          } @else {
            <p class="mt-2 text-sm text-slate-500">Not entered on both routes.</p>
          }
        </section>
      }
    </div>
  `,
})
export class RaahRouteCompareComponent {
  readonly viewerRoute = input<RaahPublicRouteSummary | null>(null);
  readonly matchedRoute = input<RaahPublicRouteSummary | null>(null);
  readonly whyLegs = input<RaahLeadWhyMatch[]>([]);
  readonly viewerName = input('You');
  readonly matchedName = input('Member');

  protected readonly compareLegs = computed<CompareLeg[]>(() => {
    return (['Going', 'Return'] as const).map((legType) =>
      this.buildLeg(legType),
    );
  });

  protected legLabel(legType: string): string {
    return raahLegLabel(legType);
  }

  private buildLeg(legType: 'Going' | 'Return'): CompareLeg {
    const viewer = legType === 'Going' ? this.viewerRoute()?.going ?? null : this.viewerRoute()?.return ?? null;
    const matched = legType === 'Going' ? this.matchedRoute()?.going ?? null : this.matchedRoute()?.return ?? null;
    const why = this.whyLegs().find((leg) => leg.legType === legType);
    const viewerPoints = raahPublicPoints(viewer);
    const matchedPoints = raahPublicPoints(matched);
    const sharedViewer = why?.sharedPoints.map((point) => point.name) ?? [];
    const sharedMatched = why?.sharedPoints.map((point) => point.matchedName) ?? [];
    const length = Math.max(viewerPoints.length, matchedPoints.length);
    const rows: CompareRow[] = [];

    for (let index = 0; index < length; index += 1) {
      const viewerName = viewerPoints[index] ?? null;
      const matchedName = matchedPoints[index] ?? null;
      rows.push({
        position: index + 1,
        viewerName,
        viewerShared: viewerName ? raahMatchesShared(viewerName, sharedViewer) : false,
        matchedName,
        matchedShared: matchedName ? raahMatchesShared(matchedName, sharedMatched) : false,
      });
    }

    return {
      legType,
      viewer,
      matched,
      rows,
      hasData: viewerPoints.length > 0 || matchedPoints.length > 0,
    };
  }
}
