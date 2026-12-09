import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RaahRouteService } from '@org/api-services';
import { ToastService } from '@org/ui';
import {
  RaahBannerComponent,
  RaahConfirmDialogComponent,
  RaahConnectivityService,
  RaahPageHeaderComponent,
  raahErrorMessage,
} from '@org/member-feature-profile';
import { RaahRouteLineComponent } from '../components/raah-route-line.component';
import { RaahRouteStore } from '../services/raah-route.store';
import {
  raahRouteCitiesLabel,
  raahRouteDate,
  raahRouteDaysSummary,
  raahRouteStatusClass,
  raahRouteStatusLabel,
  raahRouteTimeLabel,
  raahRouteTypeClass,
} from '../utils/raah-route.utils';

@Component({
  selector: 'app-my-route',
  standalone: true,
  imports: [
    RouterLink,
    RaahBannerComponent,
    RaahConfirmDialogComponent,
    RaahPageHeaderComponent,
    RaahRouteLineComponent,
  ],
  templateUrl: './my-route.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyRouteComponent implements OnInit {
  private readonly store = inject(RaahRouteStore);
  private readonly api = inject(RaahRouteService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly connectivity = inject(RaahConnectivityService);

  protected readonly route = this.store.route;
  protected readonly loading = this.store.loading;
  protected readonly error = this.store.error;
  protected readonly isOnline = this.connectivity.isOnline;

  protected readonly creating = signal(false);
  protected readonly switchingOff = signal(false);
  protected readonly switchOffOpen = signal(false);
  protected readonly actionError = signal<string | null>(null);

  protected readonly statusLabel = computed(() => raahRouteStatusLabel(this.route()?.status));
  protected readonly statusClass = computed(() => raahRouteStatusClass(this.route()?.status));
  protected readonly typeClass = computed(() => raahRouteTypeClass(this.route()?.routeType));
  protected readonly cities = computed(() =>
    raahRouteCitiesLabel(this.route()?.startCity, this.route()?.endCity),
  );
  protected readonly goingDays = computed(() =>
    raahRouteDaysSummary(this.route()?.going?.days),
  );
  protected readonly goingTime = computed(() =>
    raahRouteTimeLabel(this.route()?.going?.departureTime),
  );
  protected readonly returnDays = computed(() =>
    raahRouteDaysSummary(this.route()?.return?.days),
  );
  protected readonly returnTime = computed(() =>
    raahRouteTimeLabel(this.route()?.return?.departureTime),
  );
  protected readonly activeSince = computed(() => raahRouteDate(this.route()?.activeSinceUtc));
  protected readonly deactivatedAt = computed(() =>
    raahRouteDate(this.route()?.deactivatedAtUtc),
  );

  protected readonly canEdit = computed(() => !!this.route()?.canEdit);
  protected readonly canSwitchOff = computed(() => !!this.route()?.canDeactivate);
  protected readonly canReactivate = computed(() => !!this.route()?.canReactivate);
  protected readonly isDraft = computed(() => this.route()?.status === 'Draft');
  protected readonly isUnderReview = computed(() => this.route()?.status === 'UnderReview');
  protected readonly isInvalid = computed(() => this.route()?.status === 'Invalid');
  protected readonly isInactive = computed(() => this.route()?.status === 'Inactive');
  protected readonly hasReturn = computed(() => !!this.route()?.return);

  ngOnInit(): void {
    this.reload(false);
  }

  protected retry(): void {
    this.reload(true);
  }

  protected createRoute(): void {
    if (!this.isOnline() || this.creating()) return;
    this.creating.set(true);
    this.actionError.set(null);
    this.api.createDraft().subscribe({
      next: (route) => {
        this.creating.set(false);
        this.store.setRoute(route);
        this.router.navigate(['/route/edit']);
      },
      error: (error: unknown) => {
        this.creating.set(false);
        this.actionError.set(
          raahErrorMessage(error, 'Your route could not be created. Try again.'),
        );
      },
    });
  }

  protected openSwitchOff(): void {
    this.actionError.set(null);
    this.switchOffOpen.set(true);
  }

  protected cancelSwitchOff(): void {
    if (this.switchingOff()) return;
    this.switchOffOpen.set(false);
  }

  protected confirmSwitchOff(): void {
    const route = this.route();
    if (!route || this.switchingOff() || !this.isOnline()) return;

    this.switchingOff.set(true);
    this.actionError.set(null);
    this.api.deactivate(route.routeId, true).subscribe({
      next: (result) => {
        this.switchingOff.set(false);
        this.switchOffOpen.set(false);
        this.toast.show('Your route is switched off.', 'success');
        if (result.connectionsKept) {
          this.toast.show('Your connections and chats are unchanged.', 'info');
        }
        this.reload(true);
      },
      error: (error: unknown) => {
        this.switchingOff.set(false);
        this.switchOffOpen.set(false);
        this.actionError.set(
          raahErrorMessage(
            error,
            'We could not switch off your route. Nothing was changed. Try again.',
          ),
        );
      },
    });
  }

  protected reactivate(): void {
    this.router.navigate(['/route/review']);
  }

  private reload(force: boolean): void {
    this.store.load(force).subscribe({ error: () => undefined });
  }
}
