import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { MediaService, RaahProfileService } from '@org/api-services';
import { RaahPublicLeg, RaahPublicProfile } from '@org/shared-models';
import { RaahAvatarComponent } from '../components/raah-avatar.component';
import { RaahBannerComponent } from '../components/raah-banner.component';
import { RaahPageHeaderComponent } from '../components/raah-page-header.component';
import { RaahProfileStore } from '../services/raah-profile.store';
import {
  raahErrorMessage,
  raahFormatDeparture,
  raahFormatMonthYear,
  raahRatingText,
  raahRoleChipClass,
} from '../utils/raah-profile.utils';

interface PreviewLeg {
  title: string;
  leg: RaahPublicLeg;
}

@Component({
  selector: 'app-profile-preview',
  standalone: true,
  imports: [RaahAvatarComponent, RaahBannerComponent, RaahPageHeaderComponent],
  templateUrl: './profile-preview.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePreviewComponent implements OnInit {
  private readonly api = inject(RaahProfileService);
  private readonly store = inject(RaahProfileStore);
  private readonly media = inject(MediaService);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly preview = signal<RaahPublicProfile | null>(null);

  protected readonly photoSrc = computed(() => {
    const profile = this.store.profile();
    return profile?.photoMediaId ? this.media.getFileUrl(profile.photoMediaId) : null;
  });
  protected readonly ratingText = computed(() => raahRatingText(this.preview()?.rating));
  protected readonly memberSince = computed(() =>
    raahFormatMonthYear(this.preview()?.memberSince),
  );
  protected readonly roleChipClass = computed(() =>
    raahRoleChipClass(this.preview()?.journeyRole),
  );
  protected readonly legs = computed<PreviewLeg[]>(() => {
    const route = this.preview()?.currentRoute;
    if (!route) return [];
    const items: PreviewLeg[] = [];
    if (route.going) items.push({ title: 'Going', leg: route.going });
    if (route.return) items.push({ title: 'Return', leg: route.return });
    return items;
  });

  ngOnInit(): void {
    this.load();
  }

  protected retry(): void {
    this.load();
  }

  protected joinDays(days: string[]): string {
    return days.join(', ');
  }

  protected formatTime(value: string | null): string {
    return raahFormatDeparture(value);
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.store.load().subscribe({ error: () => undefined });
    this.api.getPreview().subscribe({
      next: (preview) => {
        this.preview.set(preview);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(
          raahErrorMessage(error, 'Your public profile could not be loaded. Try again.'),
        );
      },
    });
  }
}
