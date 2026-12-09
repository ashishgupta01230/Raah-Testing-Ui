import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { RaahProfileService } from '@org/api-services';
import { AuthService } from '@org/auth';
import { LOGIN_ROUTE } from '@org/guards';
import { RaahBannerComponent } from '../components/raah-banner.component';
import { RaahConfirmDialogComponent } from '../components/raah-confirm-dialog.component';
import { RaahPageHeaderComponent } from '../components/raah-page-header.component';
import { RaahConnectivityService } from '../services/raah-connectivity.service';
import { RaahProfileStore } from '../services/raah-profile.store';
import { raahErrorMessage } from '../utils/raah-profile.utils';

@Component({
  selector: 'app-deactivate-account',
  standalone: true,
  imports: [
    RouterLink,
    RaahBannerComponent,
    RaahConfirmDialogComponent,
    RaahPageHeaderComponent,
  ],
  templateUrl: './deactivate-account.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeactivateAccountComponent implements OnDestroy {
  private readonly api = inject(RaahProfileService);
  private readonly store = inject(RaahProfileStore);
  private readonly auth = inject(AuthService);
  private readonly connectivity = inject(RaahConnectivityService);
  private readonly loginRoute = inject(LOGIN_ROUTE);

  protected readonly checked = signal(false);
  protected readonly dialogOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal(false);
  protected readonly isOnline = this.connectivity.isOnline;
  protected readonly canDeactivate = computed(
    () => this.checked() && this.isOnline() && !this.saving(),
  );

  private redirectTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnDestroy(): void {
    if (this.redirectTimer) {
      clearTimeout(this.redirectTimer);
    }
  }

  protected toggleChecked(event: Event): void {
    this.checked.set((event.target as HTMLInputElement).checked);
  }

  protected openDialog(): void {
    if (!this.canDeactivate()) return;
    this.error.set(null);
    this.dialogOpen.set(true);
  }

  protected closeDialog(): void {
    if (this.saving()) return;
    this.dialogOpen.set(false);
  }

  protected deactivate(): void {
    if (!this.isOnline()) {
      this.error.set('You are offline. Check your connection and try again.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.api.deactivateAccount(true).subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.success.set(true);
        this.store.clear();
        this.auth.setUnauthenticated();
        this.redirectTimer = setTimeout(() => this.goToLogin(), 6000);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.error.set(
          raahErrorMessage(
            error,
            'We could not deactivate your account. Nothing was changed. Try again.',
          ),
        );
      },
    });
  }

  protected goToLogin(): void {
    if (this.redirectTimer) {
      clearTimeout(this.redirectTimer);
      this.redirectTimer = null;
    }
    window.location.replace(this.loginRoute);
  }
}
