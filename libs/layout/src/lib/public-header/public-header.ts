import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { AuthService } from '@org/auth';
import { APP_URLS } from '@org/constants';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-public-header',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './public-header.html',
  styleUrl: './public-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicHeaderComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly showMobileMenu = signal(false);
  readonly isScrolled = signal(false);

  readonly navLinks = [
    { label: 'Overview', fragment: 'overview' },
    { label: 'How it works', fragment: 'how-it-works' },
    { label: 'Roles', fragment: 'roles' },
    { label: 'Corridors', fragment: 'corridors' },
    { label: 'Safety', fragment: 'safety' },
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.closeMobileMenu());

    this.destroyRef.onDestroy(() => this.syncScrollLock(false));
  }

  toggleMobileMenu(): void {
    this.showMobileMenu.update((isOpen) => !isOpen);
    this.syncScrollLock(this.showMobileMenu());
  }

  closeMobileMenu(): void {
    if (!this.showMobileMenu()) return;
    this.showMobileMenu.set(false);
    this.syncScrollLock(false);
  }

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    this.isScrolled.set(window.scrollY > 12);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMobileMenu();
  }

  goToDashboard(): void {
    const roles = this.authService.roles();
    window.location.href = roles.includes('admin') ? APP_URLS.ADMIN : APP_URLS.MEMBER;
  }

  private syncScrollLock(locked: boolean): void {
    this.document.body.style.overflow = locked ? 'hidden' : '';
  }
}
