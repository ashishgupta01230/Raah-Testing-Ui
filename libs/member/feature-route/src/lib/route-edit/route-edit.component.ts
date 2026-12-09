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
import { ActivatedRoute, Router } from '@angular/router';
import { RaahRouteService } from '@org/api-services';
import {
  RaahCity,
  RaahRoute,
  RaahRouteOptions,
  RaahValidatePointsResult,
} from '@org/shared-models';
import { ToastService } from '@org/ui';
import {
  RaahBannerComponent,
  RaahConfirmDialogComponent,
  RaahConnectivityService,
  RaahPageHeaderComponent,
  RaahSheetComponent,
  raahErrorMessage,
} from '@org/member-feature-profile';
import { map, of, switchMap } from 'rxjs';
import { RaahStepperComponent, RaahStepperStep } from '../components/raah-stepper.component';
import { RaahRouteDraftStore } from '../services/raah-route-draft.store';
import { RaahRouteStore } from '../services/raah-route.store';
import {
  RAAH_ROUTE_DAY_ORDER,
  raahRouteDaysSummary,
  raahRouteLegIsComplete,
  raahRouteTimeLabel,
  raahRouteToMinutes,
} from '../utils/raah-route.utils';

type LegName = 'Going' | 'Return';

const PHONE_OR_LINK = /(\d{10,}|https?:\/\/|www\.|\.com|@)/i;

@Component({
  selector: 'app-route-edit',
  standalone: true,
  imports: [
    RaahBannerComponent,
    RaahConfirmDialogComponent,
    RaahPageHeaderComponent,
    RaahSheetComponent,
    RaahStepperComponent,
  ],
  templateUrl: './route-edit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteEditComponent implements OnInit {
  private readonly api = inject(RaahRouteService);
  private readonly store = inject(RaahRouteStore);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly draftStore = inject(RaahRouteDraftStore);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly connectivity = inject(RaahConnectivityService);
  protected readonly isOnline = this.connectivity.isOnline;

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly options = signal<RaahRouteOptions | null>(null);
  protected readonly cities = signal<RaahCity[]>([]);
  protected readonly route = signal<RaahRoute | null>(null);

  protected readonly step = signal<1 | 2 | 3>(1);
  protected readonly legTab = signal<LegName>('Going');

  protected readonly startCityId = signal<number | null>(null);
  protected readonly endCityId = signal<number | null>(null);
  protected readonly goingPoints = signal<string[]>(['', '']);
  protected readonly returnPoints = signal<string[] | null>(null);
  protected readonly goingDays = signal<string[]>([]);
  protected readonly returnDays = signal<string[]>([]);
  protected readonly goingTime = signal('08:00');
  protected readonly returnTime = signal('');

  protected readonly pointErrors = signal<Record<LegName, (string | null)[]>>({
    Going: [],
    Return: [],
  });
  protected readonly cityError = signal<string | null>(null);
  protected readonly daysError = signal<string | null>(null);
  protected readonly timeError = signal<string | null>(null);
  protected readonly returnRequiredError = signal<string | null>(null);

  protected readonly citySheetOpen = signal(false);
  protected readonly cityName = signal('');
  protected readonly citySending = signal(false);
  protected readonly cityRequestError = signal<string | null>(null);
  protected readonly removeReturnOpen = signal(false);

  private initialSnapshot = '';

  protected readonly isActiveEdit = computed(() => this.route()?.status === 'Active');
  protected readonly isRaahi = computed(() => this.route()?.routeType === 'Raahi');
  protected readonly returnRequired = computed(() => this.options()?.returnLegRequired ?? false);
  protected readonly maxPoints = computed(() => this.options()?.maxPoints ?? 5);
  protected readonly maxIntermediate = computed(() => this.options()?.maxIntermediate ?? 3);
  protected readonly pointMin = computed(() => this.options()?.pointMin ?? 2);
  protected readonly pointMaxLength = computed(() => this.options()?.pointMaxLength ?? 100);
  protected readonly dayOptions = computed(() => this.options()?.days ?? []);
  protected readonly hasReturn = computed(() => this.returnPoints() !== null);
  protected readonly goingLimitReached = computed(
    () => this.goingPoints().length >= this.maxPoints(),
  );
  protected readonly returnLimitReached = computed(
    () => (this.returnPoints()?.length ?? 0) >= this.maxPoints(),
  );
  protected readonly goingDaysLabel = computed(() =>
    raahRouteDaysSummary(this.goingDays()),
  );
  protected readonly returnDaysLabel = computed(() =>
    raahRouteDaysSummary(this.returnDays()),
  );
  protected readonly goingTimeLabel = computed(() =>
    raahRouteTimeLabel(this.goingTime()),
  );
  protected readonly returnTimeLabel = computed(() =>
    raahRouteTimeLabel(this.returnTime()),
  );
  protected readonly returnTimeNote = computed(() => {
    if (!this.hasReturn() || !this.returnTime()) return null;
    const going = raahRouteToMinutes(this.goingTime());
    const back = raahRouteToMinutes(this.returnTime());
    if (going === null || back === null) return null;
    return back < going
      ? 'Return is earlier than Going on the same day. Double-check this is right.'
      : null;
  });
  protected readonly isDirty = signal(false);

  protected readonly activePoints = computed(() =>
    this.legTab() === 'Going' ? this.goingPoints() : (this.returnPoints() ?? []),
  );
  protected readonly activeErrors = computed(
    () => this.pointErrors()[this.legTab()] ?? [],
  );
  protected readonly activeLimitReached = computed(
    () => this.legTab() === 'Going' ? this.goingLimitReached() : this.returnLimitReached(),
  );
  protected readonly activeDaysLabel = computed(() =>
    this.legTab() === 'Going' ? this.goingDaysLabel() : this.returnDaysLabel(),
  );
  protected readonly activeTimeLabel = computed(() =>
    this.legTab() === 'Going' ? this.goingTimeLabel() : this.returnTimeLabel(),
  );
  protected readonly activeTime = computed(() =>
    this.legTab() === 'Going' ? this.goingTime() : this.returnTime(),
  );

  protected readonly steps = computed<RaahStepperStep[]>(() => {
    const citiesChosen = this.startCityId() !== null && this.endCityId() !== null;
    const goingComplete = raahRouteLegIsComplete(
      this.buildLeg('Going'),
      this.pointMin(),
    );
    const returnComplete = !this.returnRequired() && !this.hasReturn()
      ? true
      : raahRouteLegIsComplete(this.buildLeg('Return'), this.pointMin());
    const current = this.step();
    return [
      {
        key: 'Cities',
        label: 'Cities',
        state: current === 1 ? 'current' : this.cityError() ? 'error' : citiesChosen ? 'complete' : 'pending',
      },
      {
        key: 'Going',
        label: 'Going',
        state: current === 2 ? 'current' : goingComplete ? 'complete' : 'error',
      },
      {
        key: 'Return',
        label: 'Return',
        state: current === 3 ? 'current' : returnComplete ? 'complete' : this.returnRequired() ? 'error' : 'pending',
      },
      { key: 'Review', label: 'Review', state: 'pending' },
    ];
  });

  ngOnInit(): void {
    this.load();
  }

  hasUnsavedChanges(): boolean {
    return this.isDirty();
  }

  protected retry(): void {
    this.loading.set(true);
    this.saveError.set(null);
    this.load();
  }

  protected selectStep(key: string): void {
    if (key === 'Cities') {
      this.step.set(1);
      return;
    }
    if (key === 'Going') {
      this.step.set(2);
      this.legTab.set('Going');
      return;
    }
    if (key === 'Return') {
      this.step.set(3);
      this.legTab.set('Return');
      return;
    }
    this.goReview();
  }

  protected selectLeg(leg: LegName): void {
    this.legTab.set(leg);
    this.step.set(leg === 'Going' ? 2 : 3);
  }

  protected next(): void {
    if (this.step() === 1) {
      this.validateCities();
      this.step.set(2);
      this.legTab.set('Going');
      return;
    }
    if (this.step() === 2) {
      this.validateLeg('Going');
      this.step.set(3);
      this.legTab.set('Return');
      return;
    }
    this.goReview();
  }

  protected back(): void {
    if (this.step() === 1) {
      this.exit();
      return;
    }
    this.step.set((this.step() - 1) as 1 | 2);
  }

  protected exit(): void {
    if (this.isDirty() && !window.confirm('Discard changes?')) {
      return;
    }
    this.router.navigate(['/route']);
  }

  protected updatePoint(leg: LegName, index: number, value: string): void {
    const points = leg === 'Going' ? this.goingPoints() : this.returnPoints();
    if (!points) return;
    const next = [...points];
    next[index] = value;
    this.setPoints(leg, next);
    this.clearPointError(leg, index);
    this.refreshDirty();
  }

  protected addStop(leg: LegName): void {
    const points = leg === 'Going' ? this.goingPoints() : this.returnPoints();
    if (!points || points.length >= this.maxPoints()) return;
    this.setPoints(leg, [...points, '']);
    this.refreshDirty();
  }

  protected removePoint(leg: LegName, index: number): void {
    const points = leg === 'Going' ? this.goingPoints() : this.returnPoints();
    if (!points || index <= 0 || index >= points.length - 1) return;
    this.setPoints(
      leg,
      points.filter((_, i) => i !== index),
    );
    const errors = { ...this.pointErrors() };
    errors[leg] = [];
    this.pointErrors.set(errors);
    this.refreshDirty();
  }

  protected movePoint(leg: LegName, index: number, direction: -1 | 1): void {
    const points = leg === 'Going' ? this.goingPoints() : this.returnPoints();
    if (!points) return;
    const target = index + direction;
    if (target <= 0 || target >= points.length - 1) return;
    const next = [...points];
    [next[index], next[target]] = [next[target], next[index]];
    this.setPoints(leg, next);
    this.refreshDirty();
  }

  protected validatePointInput(leg: LegName, index: number, value: string): void {
    const trimmed = value.trim();
    const errors = { ...this.pointErrors() };
    const list = [...(errors[leg] ?? [])];
    if (trimmed.length < this.pointMin() || trimmed.length > this.pointMaxLength()) {
      list[index] = 'Each point must be 2 to 100 characters.';
    } else if (PHONE_OR_LINK.test(trimmed)) {
      list[index] = 'Please do not enter phone numbers or links. Use chat after connecting.';
    } else {
      list[index] = null;
    }
    errors[leg] = list;
    this.pointErrors.set(errors);
    this.validateLegRemote(leg);
  }

  protected toggleDay(leg: LegName, day: string): void {
    const days = leg === 'Going' ? this.goingDays() : this.returnDays();
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
    this.setDays(leg, next);
    this.daysError.set(null);
    this.refreshDirty();
  }

  protected setWeekdays(leg: LegName): void {
    this.setDays(leg, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    this.daysError.set(null);
    this.refreshDirty();
  }

  protected setAllDays(leg: LegName): void {
    this.setDays(leg, [...RAAH_ROUTE_DAY_ORDER]);
    this.daysError.set(null);
    this.refreshDirty();
  }

  protected isDaySelected(leg: LegName, day: string): boolean {
    return (leg === 'Going' ? this.goingDays() : this.returnDays()).includes(day);
  }

  protected setTime(leg: LegName, value: string): void {
    if (leg === 'Going') {
      this.goingTime.set(value);
    } else {
      this.returnTime.set(value);
    }
    this.timeError.set(null);
    this.refreshDirty();
  }

  protected copyReversed(): void {
    const points = this.goingPoints().map((point) => point);
    this.returnPoints.set([...points].reverse());
    this.returnDays.set([...this.goingDays()]);
    this.returnTime.set('');
    this.pointErrors.set({ ...this.pointErrors(), Return: [] });
    this.legTab.set('Return');
    this.step.set(3);
    this.refreshDirty();
  }

  protected addReturnLeg(): void {
    this.returnPoints.set(['', '']);
    this.returnDays.set([...this.goingDays()]);
    this.returnTime.set('');
    this.pointErrors.set({ ...this.pointErrors(), Return: [] });
    this.legTab.set('Return');
    this.refreshDirty();
  }

  protected requestRemoveReturn(): void {
    if (this.isActiveEdit() && this.hasReturn()) {
      this.removeReturnOpen.set(true);
      return;
    }
    this.removeReturn();
  }

  protected cancelRemoveReturn(): void {
    this.removeReturnOpen.set(false);
  }

  protected confirmRemoveReturn(): void {
    this.removeReturnOpen.set(false);
    this.removeReturn();
  }

  protected skipReturn(): void {
    if (this.returnRequired()) return;
    this.requestRemoveReturn();
  }

  protected saveDraft(): void {
    if (!this.isOnline() || this.saving()) return;
    if (this.isActiveEdit()) {
      this.goReview();
      return;
    }

    const route = this.route();
    if (!route) return;

    this.saving.set(true);
    this.saveError.set(null);
    this.api
      .save(route.routeId, this.buildRequest(true))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.saving.set(false);
          this.route.set(saved);
          this.markClean();
          this.toast.show('Draft saved.', 'success');
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.saveError.set(
            raahErrorMessage(error, 'Your draft could not be saved. Try again.'),
          );
        },
      });
  }

  protected openCitySheet(): void {
    this.cityName.set('');
    this.cityRequestError.set(null);
    this.citySheetOpen.set(true);
  }

  protected closeCitySheet(): void {
    if (this.citySending()) return;
    this.citySheetOpen.set(false);
  }

  protected submitCityRequest(): void {
    const route = this.route();
    const name = this.cityName().trim();
    if (!route || this.citySending()) return;
    if (name.length < 2) {
      this.cityRequestError.set('Enter the city name.');
      return;
    }
    if (!this.isOnline()) {
      this.cityRequestError.set('You are offline. Check your connection and try again.');
      return;
    }

    this.citySending.set(true);
    this.cityRequestError.set(null);
    this.api
      .requestCity(route.routeId, name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.citySending.set(false);
          this.citySheetOpen.set(false);
          this.toast.show('Request sent to Admin.', 'success');
        },
        error: (error: unknown) => {
          this.citySending.set(false);
          this.cityRequestError.set(
            raahErrorMessage(error, 'We could not send your city request. Try again.'),
          );
        },
      });
  }

  private load(): void {
    this.store
      .load(true)
      .pipe(
        switchMap(({ route, options }) => {
          if (!route) {
            return this.api.createDraft().pipe(map((created) => ({ route: created, options })));
          }
          return of({ route, options });
        }),
        switchMap(({ route, options }) =>
          this.api.getCities('').pipe(map((cities) => ({ route, options, cities }))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ route, options, cities }) => {
          this.options.set(options);
          this.cities.set(cities);
          this.applyRoute(route);

          const draft = this.draftStore.state();
          if (draft && draft.routeId === route.routeId) {
            this.applyFormState(draft);
            this.draftStore.clear();
          }

          const step = this.activatedRoute.snapshot.queryParamMap.get('step');
          if (step === 'going') {
            this.step.set(2);
            this.legTab.set('Going');
          } else if (step === 'return') {
            this.step.set(3);
            this.legTab.set('Return');
          }

          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.saveError.set(
            raahErrorMessage(error, 'Your route could not be loaded. Try again.'),
          );
        },
      });
  }

  private applyRoute(route: RaahRoute): void {
    this.route.set(route);
    this.startCityId.set(route.startCity?.id ?? null);
    this.endCityId.set(route.endCity?.id ?? null);

    const going = route.going;
    this.goingPoints.set(
      going?.points?.length ? going.points.slice().sort((a, b) => a.order - b.order).map((p) => p.name) : ['', ''],
    );
    this.goingDays.set(going?.days?.length ? [...going.days] : []);
    this.goingTime.set(going?.departureTime ?? '08:00');

    if (route.return) {
      this.returnPoints.set(
        route.return.points.slice().sort((a, b) => a.order - b.order).map((p) => p.name),
      );
      this.returnDays.set([...route.return.days]);
      this.returnTime.set(route.return.departureTime ?? '');
    } else {
      this.returnPoints.set(null);
      this.returnDays.set([]);
      this.returnTime.set('');
    }

    this.pointErrors.set({ Going: [], Return: [] });
    this.cityError.set(null);
    this.daysError.set(null);
    this.timeError.set(null);
    this.returnRequiredError.set(null);
    this.markClean();
  }

  private applyFormState(state: {
    startCityId: number | null;
    endCityId: number | null;
    going: { points: string[]; days: string[]; departureTime: string };
    returnLeg: { points: string[]; days: string[]; departureTime: string } | null;
  }): void {
    this.startCityId.set(state.startCityId);
    this.endCityId.set(state.endCityId);
    this.goingPoints.set([...state.going.points]);
    this.goingDays.set([...state.going.days]);
    this.goingTime.set(state.going.departureTime);
    if (state.returnLeg) {
      this.returnPoints.set([...state.returnLeg.points]);
      this.returnDays.set([...state.returnLeg.days]);
      this.returnTime.set(state.returnLeg.departureTime);
    } else {
      this.returnPoints.set(null);
      this.returnDays.set([]);
      this.returnTime.set('');
    }
    this.markClean();
  }

  private goReview(): void {
    const valid = this.validateAll();
    if (!valid) return;

    const route = this.route();
    if (!route) return;

    const state = {
      routeId: route.routeId,
      startCityId: this.startCityId(),
      endCityId: this.endCityId(),
      going: this.buildLeg('Going'),
      returnLeg: this.hasReturn() ? this.buildLeg('Return') : null,
    };

    if (route.status === 'Draft' && !this.isActiveEdit()) {
      if (!this.isOnline() || this.saving()) return;
      this.saving.set(true);
      this.saveError.set(null);
      this.api
        .save(route.routeId, this.buildRequest(true))
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (saved) => {
            this.saving.set(false);
            this.route.set(saved);
            this.markClean();
            this.draftStore.set(state);
            this.router.navigate(['/route/review']);
          },
          error: (error: unknown) => {
            this.saving.set(false);
            this.saveError.set(
              raahErrorMessage(error, 'Your route could not be saved. Try again.'),
            );
          },
        });
      return;
    }

    this.draftStore.set(state);
    this.router.navigate(['/route/review']);
  }

  private validateAll(): boolean {
    const citiesOk = this.validateCities();
    const goingOk = this.validateLeg('Going');
    const returnOk = this.hasReturn() ? this.validateLeg('Return') : true;
    let requiredOk = true;
    if (this.returnRequired() && !this.hasReturn()) {
      this.returnRequiredError.set('This route needs a return leg. Add it to continue.');
      requiredOk = false;
    } else {
      this.returnRequiredError.set(null);
    }

    if (!citiesOk) {
      this.step.set(1);
      return false;
    }
    if (!goingOk) {
      this.step.set(2);
      this.legTab.set('Going');
      return false;
    }
    if (!returnOk || !requiredOk) {
      this.step.set(3);
      this.legTab.set('Return');
      return false;
    }
    return true;
  }

  private validateCities(): boolean {
    if (this.startCityId() === null || this.endCityId() === null) {
      this.cityError.set('Choose the start and end city.');
      return false;
    }
    this.cityError.set(null);
    return true;
  }

  private validateLeg(leg: LegName): boolean {
    const points = leg === 'Going' ? this.goingPoints() : this.returnPoints();
    const days = leg === 'Going' ? this.goingDays() : this.returnDays();
    const time = leg === 'Going' ? this.goingTime() : this.returnTime();
    const errors = { ...this.pointErrors() };

    if (!points) {
      errors[leg] = [];
      this.pointErrors.set(errors);
      return true;
    }

    const list: (string | null)[] = points.map((point) => {
      const trimmed = point.trim();
      if (trimmed.length < this.pointMin() || trimmed.length > this.pointMaxLength()) {
        return 'Each point must be 2 to 100 characters.';
      }
      if (PHONE_OR_LINK.test(trimmed)) {
        return 'Please do not enter phone numbers or links. Use chat after connecting.';
      }
      return null;
    });

    errors[leg] = list;
    this.pointErrors.set(errors);

    const pointsOk = list.every((message) => message === null) && points.length >= this.pointMin();
    const daysOk = days.length > 0;
    const timeOk = !!time;

    if (leg === 'Going') {
      this.daysError.set(daysOk ? null : 'Choose at least one day.');
      this.timeError.set(timeOk ? null : 'Enter the departure time.');
    } else if (this.hasReturn()) {
      this.daysError.set(daysOk ? null : 'Choose at least one day.');
      this.timeError.set(timeOk ? null : 'Enter the departure time.');
    }

    return pointsOk && daysOk && timeOk;
  }

  private validateLegRemote(leg: LegName): void {
    const route = this.route();
    const points = leg === 'Going' ? this.goingPoints() : this.returnPoints();
    if (!route || !points) return;
    const values = points.map((point) => point.trim());
    if (values.some((value) => value.length < this.pointMin())) return;

    this.api
      .validatePoints(route.routeId, { legType: leg, points: values })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result: RaahValidatePointsResult) => {
          const errors = { ...this.pointErrors() };
          const list = [...(errors[leg] ?? [])];
          for (const item of result.points) {
            if (item.errorCode) {
              list[item.order - 1] = item.message ?? 'Check this point.';
            }
          }
          errors[leg] = list;
          this.pointErrors.set(errors);
        },
        error: () => undefined,
      });
  }

  private setPoints(leg: LegName, points: string[]): void {
    if (leg === 'Going') {
      this.goingPoints.set(points);
    } else {
      this.returnPoints.set(points);
    }
  }

  private setDays(leg: LegName, days: string[]): void {
    if (leg === 'Going') {
      this.goingDays.set(days);
    } else {
      this.returnDays.set(days);
    }
  }

  private clearPointError(leg: LegName, index: number): void {
    const errors = { ...this.pointErrors() };
    const list = [...(errors[leg] ?? [])];
    list[index] = null;
    errors[leg] = list;
    this.pointErrors.set(errors);
  }

  private removeReturn(): void {
    if (this.isActiveEdit() && this.hasReturn()) {
      this.toast.show('Leads that matched only on Return will be withdrawn.', 'info');
    }
    this.returnPoints.set(null);
    this.returnDays.set([]);
    this.returnTime.set('');
    this.pointErrors.set({ ...this.pointErrors(), Return: [] });
    this.legTab.set('Going');
    this.step.set(2);
    this.refreshDirty();
  }

  private buildLeg(leg: LegName): {
    points: string[];
    days: string[];
    departureTime: string;
  } {
    if (leg === 'Going') {
      return {
        points: this.goingPoints().map((point) => point.trim()),
        days: [...this.goingDays()],
        departureTime: this.goingTime(),
      };
    }
    return {
      points: (this.returnPoints() ?? []).map((point) => point.trim()),
      days: [...this.returnDays()],
      departureTime: this.returnTime(),
    };
  }

  private buildRequest(saveAsDraft: boolean) {
    return {
      startCityId: this.startCityId(),
      endCityId: this.endCityId(),
      going: this.buildLeg('Going'),
      return: this.hasReturn() ? this.buildLeg('Return') : null,
      saveAsDraft,
    };
  }

  private markClean(): void {
    this.initialSnapshot = this.snapshot();
    this.isDirty.set(false);
  }

  private refreshDirty(): void {
    this.isDirty.set(this.snapshot() !== this.initialSnapshot);
  }

  private snapshot(): string {
    return JSON.stringify({
      startCityId: this.startCityId(),
      endCityId: this.endCityId(),
      going: this.buildLeg('Going'),
      returnLeg: this.hasReturn() ? this.buildLeg('Return') : null,
    });
  }
}
