import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MediaService } from '@org/api-services';
import { AuthService } from '@org/auth';
import { RaahBannerComponent } from '../components/raah-banner.component';
import { RaahAvatarComponent } from '../components/raah-avatar.component';
import { RaahProfileStore } from '../services/raah-profile.store';
import {
  raahFormatMonthYear,
  raahRatingText,
  raahRoleChipClass,
} from '../utils/raah-profile.utils';

const SETUP_DISMISSED_KEY = 'raah.me.setup-dismissed';

@Component({
  selector: 'app-me-hub',
  standalone: true,
  imports: [RouterLink, RaahAvatarComponent, RaahBannerComponent],
  templateUrl: './me-hub.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MeHubComponent implements OnInit {
  private readonly store = inject(RaahProfileStore);
  private readonly media = inject(MediaService);
  private readonly auth = inject(AuthService);

  protected readonly profile = this.store.profile;
  protected readonly loading = this.store.loading;
  protected readonly error = this.store.error;
  protected readonly setupDismissed = signal(readDismissed());
  protected readonly upcoming = [
    'Ratings I received and gave',
    'Blocked members',
    'My reports',
    'Notification settings',
    'Terms, Privacy and Safety',
    'Account and password',
  ];

  protected readonly photoSrc = computed(() => {
    const profile = this.profile();
    if (!profile) return null;
    return profile.photoMediaId
      ? this.media.getFileUrl(profile.photoMediaId)
      : profile.photoUrl;
  });

  protected readonly ratingText = computed(() => raahRatingText(this.profile()?.rating));
  protected readonly memberSince = computed(() =>
    raahFormatMonthYear(this.profile()?.memberSince),
  );
  protected readonly roleChipClass = computed(() =>
    raahRoleChipClass(this.profile()?.journeyRole),
  );
  protected readonly showSetup = computed(() => {
    const profile = this.profile();
    if (!profile || this.setupDismissed()) return false;
    return !profile.profileComplete;
  });

  ngOnInit(): void {
    this.reload(false);
  }

  protected retry(): void {
    this.reload(true);
  }

  protected dismissSetup(): void {
    this.setupDismissed.set(true);
    try {
      sessionStorage.setItem(SETUP_DISMISSED_KEY, '1');
    } catch {
      // Session storage can be unavailable; dismissal still applies for this view.
    }
  }

  protected logout(): void {
    this.auth.logout().subscribe({ error: () => undefined });
  }

  private reload(force: boolean): void {
    this.store.load(force).subscribe({ error: () => undefined });
  }
}

function readDismissed(): boolean {
  try {
    return sessionStorage.getItem(SETUP_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}
