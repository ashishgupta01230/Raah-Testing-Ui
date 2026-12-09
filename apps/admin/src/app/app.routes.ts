import { Routes } from '@angular/router';
import { authGuard, roleGuard } from '@org/guards';
import { AdminLayoutComponent } from './admin-layout';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard, roleGuard(['admin'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/matching/admin-dashboard-page').then(
            (m) => m.AdminDashboardPage,
          ),
      },
      {
        path: 'matching-health',
        loadComponent: () =>
          import('./pages/matching/matching-health-page').then(
            (m) => m.MatchingHealthPage,
          ),
      },
      {
        path: 'config',
        loadComponent: () =>
          import('./pages/matching/matching-config-page').then(
            (m) => m.MatchingConfigPage,
          ),
      },
      {
        path: 'config/test-match',
        loadComponent: () =>
          import('./pages/matching/test-match-page').then((m) => m.TestMatchPage),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
