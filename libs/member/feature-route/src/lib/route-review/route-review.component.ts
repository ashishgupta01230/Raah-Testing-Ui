import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { RaahRouteService } from '@org/api-services';
import {
  RaahReviewResult,
  RaahReviewRouteRequest,
  RaahRoute,
  RaahSaveRouteRequest,
} from '@org/shared-models';
import { ToastService } from '@org/ui';
import {
  RaahBannerComponent,
  RaahConnectivityService,
  RaahPageHeaderComponent,
  raahErrorMessage,
} from '@org/member-feature-profile';
import { RaahRouteLineComponent } from '../components/raah-route-line.component';
import { RaahRouteDraftStore, RaahRouteFormState } from '../services/raah-route-draft.store';
import { RaahRouteStore } from '../services/raah-route.store';
import {
  raahRouteCitiesLabel,
  raahRouteDaysSummary,
  raahRouteTimeLabel,
  raahRouteTypeClass,
} from '../utils/raah-route.utils';

@Component({
  selector: 'app-route-review',
  standalone: true,
  imports: [RouterLink, RaahBannerComponent, RaahPageHeaderComponent, RaahRouteLineComponent],
  templateUrl: './route-review.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteReviewComponent implements OnInit {
  private readonly api = inject(RaahRouteService);
  private readonly store = inject(RaahRouteStore);
  private readonly draftStore = inject(RaahRouteDraftStore);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly connectivity = inject(RaahConnectivityService);
  protected readonly isOnline = this.connectivity.isOnline;

  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly review = signal<RaahReviewResult | null>(null);
  protected readonly currentRoute = signal<RaahRoute | null>(null);
  protected readonly success = signal<string | null>(null);
  private formState: RaahRouteFormState | null = null;

  protected readonly normalized = computed(() => this.review()?.normalizedRoute ?? null);
  protected readonly cities = computed(() =>
    raahRouteCitiesLabel(this.normalized()?.startCity, this.normalized()?.endCity),
  );
  protected readonly typeClass = computed(() =>
    raahRouteTypeClass(this.normalized()?.routeType),
  );
  protected readonly goingDays = computed(() =>
    raahRouteDaysSummary(this.normalized()?.going?.days),
  );
  protected readonly goingTime = computed(() =>
    raahRouteTimeLabel(this.normalized()?.going?.departureTime),
  );
  protected readonly returnDays = computed(() =>
    raahRouteDaysSummary(this.normalized()?.return?.days),
  );
  protected readonly returnTime = computed(() =>
    raahRouteTimeLabel(this.normalized()?.return?.departureTime),
  );
  protected readonly isActiveEdit = computed(() => this.currentRoute()?.status === 'Active');
  protected readonly canActivate = computed(() => !!this.review()?.canActivate);
  protected readonly actionLabel = computed(() =>
    this.isActiveEdit() ? 'Save changes' : 'Activate route',
  );

  ngOnInit(): void {
    this.load();
  }

  protected retry(): void {
    this.loading.set(true);
    this.error.set(null);
    this.load();
  }

  protected goBack(): void {
    this.router.navigate(['/route/edit']);
  }

  protected fix(checkCode: string): void {
    const check = this.review()?.checks.find((item) => item.code === checkCode);
    const step = check?.tab === 'Cities' ? 'cities' : check?.tab === 'Return' ? 'return' : 'going';
    this.router.navigate(['/route/edit'], { queryParams: { step } });
  }

  protected submit(): void {
    if (!this.isOnline() || this.submitting() || !this.canActivate()) return;
    const route = this.currentRoute();
    const form = this.formState;
    if (!route || !form) return;

    this.submitting.set(true);
    this.error.set(null);

    if (this.isActiveEdit()) {
      const payload: RaahSaveRouteRequest = {
        startCityId: form.startCityId,
        endCityId: form.endCityId,
        going: form.going,
        return: form.returnLeg,
        saveAsDraft: false,
      };
      this.api
        .save(route.routeId, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (saved) => {
            this.submitting.set(false);
            this.draftStore.clear();
            this.store.setRoute(saved);
            this.toast.show('Your route changes are saved.', 'success');
            this.router.navigate(['/route']);
          },
          error: (error: unknown) => {
            this.submitting.set(false);
            this.error.set(
              raahErrorMessage(error, 'Your changes could not be saved. Try again.'),
            );
          },
        });
      return;
    }

    this.api
      .activate(route.routeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.submitting.set(false);
          this.draftStore.clear();
          this.success.set(
            `Your route is active. We are looking for people who travel your way. This usually takes under a minute. (${result.routeNumber})`,
          );
          this.store.load(true).subscribe({ error: () => undefined });
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.error.set(
            raahErrorMessage(error, 'We could not activate your route. Try again.'),
          );
        },
      });
  }

  private load(): void {
    const draft = this.draftStore.state();

    this.store
      .load(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ route }) => {
          this.currentRoute.set(route);
          const state = draft ?? (route ? this.fromRoute(route) : null);
          this.formState = state;

          if (!state) {
            this.loading.set(false);
            this.error.set('Your route could not be loaded. Try again.');
            return;
          }
          this.runReview(state);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(
            raahErrorMessage(error, 'Your route could not be loaded. Try again.'),
          );
        },
      });
  }

  private runReview(state: RaahRouteFormState): void {
    const payload: RaahReviewRouteRequest = {
      startCityId: state.startCityId,
      endCityId: state.endCityId,
      going: state.going,
      return: state.returnLeg,
    };

    this.api
      .review(state.routeId, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.review.set(result);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(
            raahErrorMessage(error, 'Your route could not be reviewed. Try again.'),
          );
        },
      });
  }

  private fromRoute(route: RaahRoute): RaahRouteFormState {
    const goingPoints = route.going?.points?.length
      ? route.going.points
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((point) => point.name)
      : ['', ''];
    const returnPoints = route.return?.points?.length
      ? route.return.points
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((point) => point.name)
      : null;

    return {
      routeId: route.routeId,
      startCityId: route.startCity?.id ?? null,
      endCityId: route.endCity?.id ?? null,
      going: {
        points: goingPoints,
        days: route.going?.days?.length ? [...route.going.days] : [],
        departureTime: route.going?.departureTime ?? '',
      },
      returnLeg: returnPoints
        ? {
            points: returnPoints,
            days: route.return?.days?.length ? [...route.return.days] : [],
            departureTime: route.return?.departureTime ?? '',
          }
        : null,
    };
  }
}
