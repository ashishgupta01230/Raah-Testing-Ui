import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MediaService } from '@org/api-services';
import { RaahAvatarComponent } from '../components/raah-avatar.component';
import { RaahBannerComponent } from '../components/raah-banner.component';
import { RaahPageHeaderComponent } from '../components/raah-page-header.component';
import { RaahProfileStore } from '../services/raah-profile.store';
import {
  raahFormatMonthYear,
  raahRatingText,
  raahRoleChipClass,
} from '../utils/raah-profile.utils';

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [RouterLink, RaahAvatarComponent, RaahBannerComponent, RaahPageHeaderComponent],
  templateUrl: './my-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyProfileComponent implements OnInit {
  private readonly store = inject(RaahProfileStore);
  private readonly media = inject(MediaService);

  protected readonly profile = this.store.profile;
  protected readonly loading = this.store.loading;
  protected readonly error = this.store.error;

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
  protected readonly genderHelp = computed(() => {
    const profile = this.profile();
    if (profile?.flags.canEditGender) {
      return 'Contact support if this needs to change.';
    }
    return 'Gender cannot be changed after registration. Contact support if it is incorrect.';
  });

  ngOnInit(): void {
    this.reload(false);
  }

  protected retry(): void {
    this.reload(true);
  }

  private reload(force: boolean): void {
    this.store.load(force).subscribe({ error: () => undefined });
  }
}
