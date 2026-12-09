import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RaahProfileService } from '@org/api-services';
import { AuthService } from '@org/auth';
import { LOGIN_ROUTE } from '@org/guards';
import { raahMaskEmail } from '../utils/raah-profile.utils';

type VerifyState = 'checking' | 'success' | 'expired' | 'used' | 'invalid';

@Component({
  selector: 'app-email-verify',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './email-verify.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmailVerifyComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(RaahProfileService);
  private readonly auth = inject(AuthService);
  private readonly loginRoute = inject(LOGIN_ROUTE);

  protected readonly state = signal<VerifyState>('checking');
  protected readonly maskedEmail = signal('');
  protected readonly serverMessage = signal('');
  protected readonly isAuthenticated = this.auth.isAuthenticated;
  protected readonly primaryLabel = computed(() => {
    if (this.state() === 'success') {
      return this.isAuthenticated() ? 'Go to Me' : 'Go to log in';
    }
    return this.isAuthenticated() ? 'Request a new link' : 'Go to log in';
  });

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.state.set('invalid');
      return;
    }

    this.api.verifyEmailChange(token).subscribe({
      next: (result) => {
        this.maskedEmail.set(raahMaskEmail(result.email));
        this.serverMessage.set(result.message);
        this.state.set('success');
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : 0;
        if (status === 410) {
          this.state.set('expired');
        } else if (status === 409) {
          this.state.set('used');
        } else {
          this.state.set('invalid');
        }
      },
    });
  }

  protected handlePrimary(): void {
    if (this.state() === 'success') {
      this.goToDestination();
      return;
    }
    if (this.isAuthenticated()) {
      this.router.navigate(['/profile/edit']);
      return;
    }
    this.goToLogin();
  }

  protected goToLogin(): void {
    window.location.replace(this.loginRoute);
  }

  private goToDestination(): void {
    if (this.isAuthenticated()) {
      this.router.navigate(['/me']);
      return;
    }
    this.goToLogin();
  }
}
