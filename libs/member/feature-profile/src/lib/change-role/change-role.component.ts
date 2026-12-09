import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RaahProfileService } from '@org/api-services';
import { RaahProfileOptions, RaahRoleChangePreflight, RaahRoleChangeResult } from '@org/shared-models';
import { forkJoin } from 'rxjs';
import { RaahBannerComponent } from '../components/raah-banner.component';
import { RaahPageHeaderComponent } from '../components/raah-page-header.component';
import { RaahConnectivityService } from '../services/raah-connectivity.service';
import { RaahProfileStore } from '../services/raah-profile.store';
import { raahErrorCode, raahErrorMessage } from '../utils/raah-profile.utils';

type RoleChangeStep = 'intro' | 'vehicle' | 'success';

@Component({
  selector: 'app-change-role',
  standalone: true,
  imports: [RouterLink, RaahBannerComponent, RaahPageHeaderComponent],
  templateUrl: './change-role.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangeRoleComponent implements OnInit {
  private readonly api = inject(RaahProfileService);
  private readonly store = inject(RaahProfileStore);
  private readonly connectivity = inject(RaahConnectivityService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly preflight = signal<RaahRoleChangePreflight | null>(null);
  protected readonly options = signal<RaahProfileOptions | null>(null);
  protected readonly step = signal<RoleChangeStep>('intro');
  protected readonly targetRole = signal<string>('Raahi');
  protected readonly selectedVehicle = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly result = signal<RaahRoleChangeResult | null>(null);
  protected readonly isOnline = this.connectivity.isOnline;

  private readonly attemptedWithRoute = signal(false);

  protected readonly hasActiveRoute = computed(() => this.preflight()?.hasActiveRoute ?? false);
  protected readonly requiresVehicle = computed(
    () => this.targetRole() === 'Raahi' && (this.preflight()?.requiresVehicle ?? false),
  );
  protected readonly vehicleOptions = computed(
    () =>
      this.options()?.vehicleTypes ?? [
        { value: 'Bike', label: 'Bike' },
        { value: 'Car', label: 'Car' },
      ],
  );
  protected readonly routeSummary = computed(() => this.preflight()?.activeRouteSummary ?? null);
  protected readonly primaryLabel = computed(() =>
    this.hasActiveRoute() ? 'Deactivate route and continue' : `Continue as ${this.targetRole()}`,
  );

  ngOnInit(): void {
    this.load();
  }

  protected retry(): void {
    this.load();
  }

  protected beginChange(): void {
    this.actionError.set(null);
    if (this.targetRole() === 'Raahi' && this.requiresVehicle()) {
      this.step.set('vehicle');
      return;
    }
    this.submitChange();
  }

  protected backToIntro(): void {
    this.actionError.set(null);
    this.step.set('intro');
  }

  protected selectVehicle(value: string): void {
    this.selectedVehicle.set(value);
    this.actionError.set(null);
  }

  protected submitVehicle(): void {
    if (!this.selectedVehicle()) {
      this.actionError.set('Choose Bike or Car to continue as a Raahi.');
      return;
    }
    this.submitChange();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.actionError.set(null);
    this.step.set('intro');

    forkJoin({
      preflight: this.api.getRoleChangePreflight(),
      options: this.api.getOptions(),
    }).subscribe({
      next: ({ preflight, options }) => {
        this.preflight.set(preflight);
        this.options.set(options);
        this.targetRole.set(
          preflight.targetRoles[0] ??
            (preflight.currentRole === 'Saathi' ? 'Raahi' : 'Saathi'),
        );
        this.selectedVehicle.set(null);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(
          raahErrorMessage(error, 'Your role options could not be loaded. Try again.'),
        );
      },
    });
  }

  private submitChange(): void {
    if (!this.isOnline()) {
      this.actionError.set('You are offline. Check your connection and try again.');
      return;
    }
    if (this.saving()) return;

    const newRole = this.targetRole();
    const vehicle =
      newRole === 'Raahi' && this.requiresVehicle() ? this.selectedVehicle() : null;
    if (newRole === 'Raahi' && this.requiresVehicle() && !vehicle) {
      this.actionError.set('Choose Bike or Car to continue as a Raahi.');
      this.step.set('vehicle');
      return;
    }

    this.attemptedWithRoute.set(this.hasActiveRoute());
    this.saving.set(true);
    this.actionError.set(null);

    this.api
      .changeRole({
        newRole,
        vehicleType: vehicle,
        confirmDeactivateActiveRoute: this.hasActiveRoute(),
      })
      .subscribe({
        next: (result) => {
          this.saving.set(false);
          this.result.set(result);
          this.step.set('success');
          this.store.patchProfile({
            journeyRole: result.journeyRole,
            vehicle: result.vehicle,
          });
          this.store.load(true).subscribe({ error: () => undefined });
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.handleRoleError(error);
        },
      });
  }

  private handleRoleError(error: unknown): void {
    const code = raahErrorCode(error);
    const fallback = 'We could not change your role. Try again.';

    if (code === 'ROUTE_DEACTIVATION_REQUIRED') {
      this.actionError.set('Turn off your current route before changing role.');
      this.step.set('intro');
      this.store.load(true).subscribe({ error: () => undefined });
      return;
    }
    if (code === 'ROUTE_DEACTIVATION_FAILED') {
      this.actionError.set(
        'Your current route could not be turned off. Please try again.',
      );
      this.step.set('intro');
      return;
    }
    if (code === 'VEHICLE_REQUIRED' || code === 'VEHICLE_INVALID') {
      this.actionError.set('Choose Bike or Car to continue as a Raahi.');
      this.step.set('vehicle');
      return;
    }
    if (code === 'ROLE_UNCHANGED') {
      this.actionError.set('You already have this journey role.');
      return;
    }

    const message = raahErrorMessage(error, fallback);
    if (!this.attemptedWithRoute()) {
      this.actionError.set(message);
      return;
    }

    this.api.getRoleChangePreflight().subscribe({
      next: (preflight) => {
        this.preflight.set(preflight);
        this.actionError.set(
          preflight.hasActiveRoute
            ? message
            : 'Your route is off, but your role could not be changed. Try again.',
        );
      },
      error: () => this.actionError.set(message),
    });
  }
}
