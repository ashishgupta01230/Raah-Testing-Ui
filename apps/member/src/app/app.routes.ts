import { Route } from '@angular/router';
import { AccessDeniedComponent } from '@org/ui';
import { authGuard, roleGuard } from '@org/guards';
import { MemberLayoutComponent } from './member-layout';

export const appRoutes: Route[] = [
  {
    path: 'unauthorized',
    component: AccessDeniedComponent,
  },
  {
    path: '',
    loadComponent: () =>
      import('@org/member-feature-dashboard').then((m) => m.DashboardShellComponent),
    canActivate: [authGuard, roleGuard(['member', 'admin'])],
    children: [
      { path: '', redirectTo: 'welcome-letter', pathMatch: 'full' },
      {
        path: 'welcome-letter',
        loadComponent: () =>
          import('./pages/welcome-letter/welcome-letter').then(
            (m) => m.WelcomeLetterComponent,
          ),
      },
    ],
  },
  {
    path: '',
    component: MemberLayoutComponent,
    canActivate: [authGuard, roleGuard(['member', 'admin'])],
    children: [
      {
        path: 'welcome-letter',
        loadComponent: () =>
          import('./pages/welcome-letter/welcome-letter').then(
            (m) => m.WelcomeLetterComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    loadComponent: () =>
      import('./pages/welcome-letter/welcome-letter').then(
        (m) => m.WelcomeLetterComponent,
      ),
  },
];
