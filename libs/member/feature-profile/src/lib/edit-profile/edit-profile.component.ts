import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MediaService, RaahProfileService } from '@org/api-services';
import { RaahMyProfile, RaahProfileOptions } from '@org/shared-models';
import { ToastService } from '@org/ui';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { RaahAvatarComponent } from '../components/raah-avatar.component';
import { RaahBannerComponent } from '../components/raah-banner.component';
import { RaahPageHeaderComponent } from '../components/raah-page-header.component';
import { RaahSheetComponent } from '../components/raah-sheet.component';
import { RaahConnectivityService } from '../services/raah-connectivity.service';
import { RaahProfileStore } from '../services/raah-profile.store';
import {
  raahErrorMessage,
  raahErrorCode,
  raahMaskEmail,
  raahRetryAfterSeconds,
} from '../utils/raah-profile.utils';

const PENDING_EMAIL_KEY = 'raah.profile.pending-email';

interface PendingEmailState {
  maskedNewEmail: string;
  expiresAtUtc: string;
  cooldownUntil: number;
}

interface ProfileFormValue {
  fullName: string;
  mobile: string;
  vehicle: string | null;
}

@Component({
  selector: 'app-edit-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    RaahAvatarComponent,
    RaahBannerComponent,
    RaahPageHeaderComponent,
    RaahSheetComponent,
  ],
  templateUrl: './edit-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditProfileComponent implements OnInit {
  private readonly store = inject(RaahProfileStore);
  private readonly api = inject(RaahProfileService);
  private readonly media = inject(MediaService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly connectivity = inject(RaahConnectivityService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly profile = this.store.profile;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly isOnline = this.connectivity.isOnline;
  protected readonly options = signal<RaahProfileOptions | null>(null);

  protected readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(100)],
    }),
    mobile: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d{10}$/)],
    }),
    vehicle: new FormControl<string | null>(null),
  });

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(
      map((value) => ({
        fullName: value.fullName ?? '',
        mobile: value.mobile ?? '',
        vehicle: value.vehicle ?? null,
      })),
    ),
    {
      initialValue: {
        fullName: this.form.controls.fullName.value,
        mobile: this.form.controls.mobile.value,
        vehicle: this.form.controls.vehicle.value,
      },
    },
  );
  private readonly initialValue = signal<ProfileFormValue>({
    fullName: '',
    mobile: '',
    vehicle: null,
  });

  protected readonly currentRole = computed(() => this.profile()?.journeyRole ?? 'Saathi');
  protected readonly isRaahi = computed(() => this.currentRole() === 'Raahi');
  protected readonly nameMin = computed(() => this.options()?.nameMin ?? 3);
  protected readonly nameMax = computed(() => this.options()?.nameMax ?? 100);
  protected readonly photoMaxMb = computed(() => this.options()?.photoMaxMb ?? 5);
  protected readonly linkHours = computed(() => this.options()?.emailChangeLinkHours ?? 24);
  protected readonly vehicleOptions = computed(
    () =>
      this.options()?.vehicleTypes ?? [
        { value: 'Bike', label: 'Bike' },
        { value: 'Car', label: 'Car' },
      ],
  );

  protected readonly photoSrc = computed(() => {
    const profile = this.profile();
    if (!profile) return null;
    return profile.photoMediaId
      ? this.media.getFileUrl(profile.photoMediaId)
      : profile.photoUrl;
  });
  protected readonly hasPhoto = computed(() => {
    const profile = this.profile();
    return !!profile && (!!profile.photoMediaId || !!profile.photoUrl);
  });

  protected readonly isDirty = computed(() => {
    const value = this.formValue();
    const initial = this.initialValue();
    return (
      value.fullName.trim() !== initial.fullName ||
      value.mobile.trim() !== initial.mobile ||
      (value.vehicle ?? null) !== initial.vehicle
    );
  });
  protected readonly canSave = computed(
    () => this.isOnline() && !this.saving() && this.isDirty(),
  );

  protected readonly emailSheetOpen = signal(false);
  protected readonly newEmailControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  protected readonly emailSending = signal(false);
  protected readonly emailError = signal<string | null>(null);
  protected readonly pendingEmail = signal<PendingEmailState | null>(readPendingEmail());
  private readonly now = signal(Date.now());
  protected readonly cooldownRemaining = computed(() => {
    const pending = this.pendingEmail();
    if (!pending) return 0;
    return Math.max(0, Math.ceil((pending.cooldownUntil - this.now()) / 1000));
  });
  protected readonly canRequestEmailChange = computed(() => this.cooldownRemaining() === 0);

  protected readonly photoSheetOpen = signal(false);
  protected readonly photoPreview = signal<string | null>(null);
  protected readonly photoError = signal<string | null>(null);
  protected readonly photoUploading = signal(false);
  protected readonly photoRemoving = signal(false);
  protected readonly confirmPhotoRemove = signal(false);
  protected readonly selectedPhoto = signal<File | null>(null);
  private readonly photoInput = viewChild<ElementRef<HTMLInputElement>>('photoInput');
  protected readonly photoDisplaySrc = computed(
    () => this.photoPreview() ?? this.photoSrc(),
  );

  private cooldownTimer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.loadData();

    this.cooldownTimer = setInterval(() => {
      this.now.set(Date.now());
      this.pruneExpiredPending();
    }, 1000);

    this.destroyRef.onDestroy(() => {
      if (this.cooldownTimer) {
        clearInterval(this.cooldownTimer);
      }
      this.revokePhotoPreview();
    });
  }

  hasUnsavedChanges(): boolean {
    return this.isDirty();
  }

  protected retry(): void {
    this.loading.set(true);
    this.saveError.set(null);
    this.loadData();
  }

  protected trimName(): void {
    const control = this.form.controls.fullName;
    const trimmed = control.value.trim();
    if (trimmed !== control.value) {
      control.setValue(trimmed);
    }
  }

  protected save(): void {
    this.form.markAllAsTouched();
    this.trimName();

    if (!this.isOnline()) {
      this.saveError.set('You are offline. Check your connection and try again.');
      return;
    }

    if (this.form.invalid) {
      this.saveError.set('Check the highlighted fields and try again.');
      this.focusFirstError();
      return;
    }

    if (this.saving() || !this.isDirty()) {
      return;
    }

    const value = this.form.getRawValue();
    const fullName = value.fullName.trim();
    const mobile = value.mobile.trim();
    const vehicle = this.isRaahi() ? value.vehicle : null;
    const vehicleChanged = !!vehicle && vehicle !== this.profile()?.vehicle;

    this.saving.set(true);
    this.saveError.set(null);

    this.api
      .updateMyProfile({ fullName, mobile: mobile.length > 0 ? mobile : null })
      .pipe(
        switchMap((profile) =>
          vehicleChanged && vehicle ? this.api.changeVehicle(vehicle) : of(profile),
        ),
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (profile) => {
          this.store.setProfile(profile);
          this.saving.set(false);
          this.toast.show('Profile updated.', 'success');
          this.router.navigate(['/profile']);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.saveError.set(
            raahErrorMessage(error, 'Your changes could not be saved. Try again.'),
          );
        },
      });
  }

  protected openEmailSheet(): void {
    this.newEmailControl.reset('');
    this.emailError.set(null);
    this.emailSheetOpen.set(true);
  }

  protected closeEmailSheet(): void {
    if (this.emailSending()) return;
    this.emailSheetOpen.set(false);
    this.emailError.set(null);
  }

  protected sendEmailChange(): void {
    this.newEmailControl.markAsTouched();
    const newEmail = this.newEmailControl.value.trim();
    if (this.newEmailControl.invalid) return;

    if (!this.isOnline()) {
      this.emailError.set('You are offline. Check your connection and try again.');
      return;
    }
    if (newEmail.toLowerCase() === (this.profile()?.email ?? '').toLowerCase()) {
      this.emailError.set('This is already your email address.');
      return;
    }

    this.emailSending.set(true);
    this.emailError.set(null);

    this.api
      .requestEmailChange(newEmail)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.emailSending.set(false);
          this.emailSheetOpen.set(false);
          this.persistPending({
            maskedNewEmail: result.maskedNewEmail,
            expiresAtUtc: result.expiresAtUtc,
            cooldownUntil:
              Date.now() + (this.options()?.emailResendCooldownSeconds ?? 60) * 1000,
          });
          this.now.set(Date.now());
          this.toast.show('Verification link sent.', 'success');
        },
        error: (error: unknown) => {
          this.emailSending.set(false);
          this.handleEmailChangeError(error, newEmail);
        },
      });
  }

  protected openPhotoSheet(): void {
    this.revokePhotoPreview();
    this.selectedPhoto.set(null);
    this.photoError.set(null);
    this.confirmPhotoRemove.set(false);
    this.resetPhotoInput();
    this.photoSheetOpen.set(true);
  }

  protected requestRemovePhoto(): void {
    this.openPhotoSheet();
    this.confirmPhotoRemove.set(true);
  }

  protected closePhotoSheet(): void {
    if (this.photoUploading() || this.photoRemoving()) return;
    this.revokePhotoPreview();
    this.selectedPhoto.set(null);
    this.photoError.set(null);
    this.confirmPhotoRemove.set(false);
    this.resetPhotoInput();
    this.photoSheetOpen.set(false);
  }

  protected onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.confirmPhotoRemove.set(false);
    this.photoError.set(null);
    this.revokePhotoPreview();
    this.selectedPhoto.set(null);

    if (!file) return;

    const isSupported = file.type === 'image/jpeg' || file.type === 'image/png';
    if (!isSupported) {
      this.photoError.set(`Please upload a JPG or PNG up to ${this.photoMaxMb()} MB.`);
      input.value = '';
      return;
    }
    if (file.size > this.photoMaxMb() * 1024 * 1024) {
      this.photoError.set(`Please upload a JPG or PNG up to ${this.photoMaxMb()} MB.`);
      input.value = '';
      return;
    }

    this.selectedPhoto.set(file);
    this.photoPreview.set(URL.createObjectURL(file));
  }

  protected uploadPhoto(): void {
    const file = this.selectedPhoto();
    if (!file) return;
    if (!this.isOnline()) {
      this.photoError.set('You are offline. Check your connection and try again.');
      return;
    }

    this.photoUploading.set(true);
    this.photoError.set(null);

    this.api
      .uploadPhoto(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.photoUploading.set(false);
          this.store.patchProfile({
            photoMediaId: result.mediaId,
            photoUrl: result.photoUrl,
          });
          this.toast.show('Photo updated.', 'success');
          this.closePhotoSheet();
        },
        error: (error: unknown) => {
          this.photoUploading.set(false);
          this.photoError.set(
            raahErrorMessage(error, 'The photo could not be uploaded. Try again.'),
          );
        },
      });
  }

  protected removePhoto(): void {
    if (!this.isOnline()) {
      this.photoError.set('You are offline. Check your connection and try again.');
      return;
    }

    this.photoRemoving.set(true);
    this.photoError.set(null);

    this.api
      .removePhoto()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.photoRemoving.set(false);
          this.store.patchProfile({ photoMediaId: null, photoUrl: null });
          this.toast.show('Photo removed.', 'success');
          this.closePhotoSheet();
        },
        error: (error: unknown) => {
          this.photoRemoving.set(false);
          if (raahErrorCode(error) === 'PROFILE_PHOTO_NOT_FOUND') {
            this.store.patchProfile({ photoMediaId: null, photoUrl: null });
            this.closePhotoSheet();
            return;
          }
          this.photoError.set(
            raahErrorMessage(error, 'The photo could not be removed. Try again.'),
          );
        },
      });
  }

  private loadData(): void {
    forkJoin({
      profile: this.store.load(true),
      options: this.api.getOptions(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ profile, options }) => {
          this.options.set(options);
          this.applyProfile(profile, options);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.saveError.set(
            raahErrorMessage(error, 'Your profile could not be loaded. Try again.'),
          );
        },
      });
  }

  private applyProfile(profile: RaahMyProfile, options: RaahProfileOptions): void {
    const initial: ProfileFormValue = {
      fullName: profile.fullName ?? '',
      mobile: profile.mobile ?? '',
      vehicle: profile.vehicle ?? null,
    };

    this.initialValue.set({
      fullName: initial.fullName.trim(),
      mobile: initial.mobile.trim(),
      vehicle: initial.vehicle,
    });

    this.form.controls.fullName.setValidators([
      Validators.required,
      Validators.minLength(options.nameMin),
      Validators.maxLength(options.nameMax),
    ]);
    this.form.controls.vehicle.setValidators(
      profile.journeyRole === 'Raahi' ? [Validators.required] : [],
    );

    this.form.reset(initial, { emitEvent: true });
    this.form.controls.fullName.updateValueAndValidity({ emitEvent: false });
    this.form.controls.vehicle.updateValueAndValidity({ emitEvent: false });
    this.form.markAsPristine();
  }

  private handleEmailChangeError(error: unknown, attemptedEmail: string): void {
    const code = raahErrorCode(error);
    switch (code) {
      case 'EMAIL_INVALID':
        this.emailError.set('Enter a valid email address.');
        break;
      case 'EMAIL_UNCHANGED':
        this.emailError.set('This is already your email address.');
        break;
      case 'EMAIL_IN_USE':
        this.emailError.set('This email is already registered.');
        break;
      case 'EMAIL_CHANGE_COOLDOWN': {
        const seconds =
          raahRetryAfterSeconds(error) ??
          this.options()?.emailResendCooldownSeconds ??
          60;
        const pending = this.pendingEmail();
        this.persistPending({
          maskedNewEmail: pending?.maskedNewEmail ?? raahMaskEmail(attemptedEmail),
          expiresAtUtc:
            pending?.expiresAtUtc ??
            new Date(Date.now() + this.linkHours() * 3600 * 1000).toISOString(),
          cooldownUntil: Date.now() + seconds * 1000,
        });
        this.now.set(Date.now());
        this.emailError.set(
          `Please wait ${seconds} seconds before requesting another email change.`,
        );
        break;
      }
      default:
        this.emailError.set(
          raahErrorMessage(
            error,
            'We could not send the verification link. Try again.',
          ),
        );
        break;
    }
  }

  private persistPending(state: PendingEmailState): void {
    this.pendingEmail.set(state);
    try {
      sessionStorage.setItem(PENDING_EMAIL_KEY, JSON.stringify(state));
    } catch {
      // Persisting is best-effort; the in-memory state still applies.
    }
  }

  private pruneExpiredPending(): void {
    const pending = this.pendingEmail();
    if (!pending) return;
    if (new Date(pending.expiresAtUtc).getTime() <= this.now()) {
      this.pendingEmail.set(null);
      try {
        sessionStorage.removeItem(PENDING_EMAIL_KEY);
      } catch {
        // Ignore storage errors.
      }
    }
  }

  private revokePhotoPreview(): void {
    const preview = this.photoPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    this.photoPreview.set(null);
  }

  private resetPhotoInput(): void {
    const input = this.photoInput()?.nativeElement;
    if (input) {
      input.value = '';
    }
  }

  private focusFirstError(): void {
    const controls: { invalid: boolean; id: string }[] = [
      { invalid: this.form.controls.fullName.invalid, id: 'profile-full-name' },
      { invalid: this.form.controls.mobile.invalid, id: 'profile-mobile' },
      { invalid: this.form.controls.vehicle.invalid, id: 'vehicle-Bike' },
    ];
    const first = controls.find((control) => control.invalid);
    if (first) {
      document.getElementById(first.id)?.focus();
    }
  }

  protected readonly photoFileName = computed(() => this.selectedPhoto()?.name ?? '');
}

function readPendingEmail(): PendingEmailState | null {
  try {
    const raw = sessionStorage.getItem(PENDING_EMAIL_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const record = parsed as Record<string, unknown>;
    const maskedNewEmail = record['maskedNewEmail'];
    const expiresAtUtc = record['expiresAtUtc'];
    const cooldownUntil = record['cooldownUntil'];
    if (
      typeof maskedNewEmail !== 'string' ||
      typeof expiresAtUtc !== 'string' ||
      typeof cooldownUntil !== 'number'
    ) {
      return null;
    }
    if (new Date(expiresAtUtc).getTime() <= Date.now()) {
      sessionStorage.removeItem(PENDING_EMAIL_KEY);
      return null;
    }
    return { maskedNewEmail, expiresAtUtc, cooldownUntil };
  } catch {
    return null;
  }
}
