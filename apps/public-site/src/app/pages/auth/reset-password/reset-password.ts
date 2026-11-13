import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '@org/auth';
import { TextFieldComponent } from '@org/form-controls';
import { ButtonComponent } from '@org/ui';
import { matchFieldValidator, strongPasswordValidator } from '@org/shared-utils';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TextFieldComponent, ButtonComponent],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPasswordComponent {
  private readonly token = signal<string | null>(null);

  readonly form = new FormGroup({
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, strongPasswordValidator()],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, matchFieldValidator('password')],
    }),
  });

  readonly verifying = signal(true);
  readonly tokenValid = signal(false);
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  constructor() {
    const route = inject(ActivatedRoute);
    const token = route.snapshot.queryParamMap.get('token');
    this.token.set(token);

    if (!token) {
      this.verifying.set(false);
      this.errorMessage.set('Invalid or missing reset token.');
      return;
    }

    this.authService.verifyResetToken(token).subscribe({
      next: (response) => {
        this.verifying.set(false);
        this.tokenValid.set(response.isValid);
        if (!response.isValid) {
          this.errorMessage.set(response.message || 'This reset link is invalid or has expired.');
        }
      },
      error: () => {
        this.verifying.set(false);
        this.errorMessage.set('This reset link is invalid or has expired.');
      },
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set(null);
    this.submitting.set(true);

    this.authService
      .resetPassword({
        token: this.token() ?? '',
        newPassword: this.form.controls.password.value,
        confirmPassword: this.form.controls.confirmPassword.value,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.submitted.set(true);
        },
        error: (error: Error) => {
          this.submitting.set(false);
          this.errorMessage.set(error.message ?? 'Unable to reset password. Please try again.');
        },
      });
  }

  goToLogin(): void {
    this.router.navigateByUrl('/login');
  }
}
