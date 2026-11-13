import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '@org/auth';
import { SidebarService } from '../services/sidebar.service';
import { UserDropdownComponent } from '../user-dropdown/user-dropdown';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle';
import { NotificationDropdownComponent } from '../notification-dropdown/notification-dropdown.component';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { UserInfoService } from '@org/api-services';
import { UserInfo } from '@org/shared-models';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, UserDropdownComponent, ThemeToggleComponent, NotificationDropdownComponent],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppHeaderComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly userInfoService = inject(UserInfoService);
  private readonly cdr = inject(ChangeDetectorRef);
  readonly sidebarService = inject(SidebarService);

  readonly user = signal<UserInfo | null>(null);

  readonly isMobileOpen$ = this.sidebarService.isMobileOpen$;

  ngOnInit(): void {
    this.userInfoService.getUserInfo().subscribe({
      next: (info) => {
        this.user.set(info);
        this.cdr.markForCheck();
      },
      error: () => {
        // fallback will be used
      },
    });
  }

  get userName(): string {
    const u = this.user();
    if (u?.fullName?.trim()) return u.fullName.trim();
    if (u) {
      const name = [u.firstName, u.lastName].filter(v => !!v?.trim()).join(' ');
      if (name) return name;
    }
    return 'User';
  }

  get userInitials(): string {
    const u = this.user();
    if (u?.firstName?.trim() && u?.lastName?.trim()) {
      return (u.firstName.trim()[0] + u.lastName.trim()[0]).toUpperCase();
    }
    if (u?.firstName?.trim()) return u.firstName.trim()[0].toUpperCase();
    if (u?.memberId?.trim()) return u.memberId.trim()[0].toUpperCase();
    return 'U';
  }

  get userLoginId(): string {
    return this.user()?.memberId?.trim() || '';
  }

  get userEmail(): string {
    return this.user()?.emailId?.trim() || '';
  }

  get userRole(): string {
    return this.authService.roles()[0] || 'User';
  }

  get isMember(): boolean {
    return this.authService.roles().includes('member');
  }

  get isAdmin(): boolean {
    return this.authService.roles().includes('admin');
  }

  handleToggle(): void {
    if (window.innerWidth >= 1280) {
      this.sidebarService.toggleExpanded();
    } else {
      this.sidebarService.toggleMobileOpen();
    }
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
