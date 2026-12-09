import { Route, CanDeactivateFn } from '@angular/router';
import { AccessDeniedComponent } from '@org/ui';
import { authGuard, roleGuard } from '@org/guards';
import { MemberLayoutComponent } from './member-layout';

interface UnsavedChangesAware {
  hasUnsavedChanges(): boolean;
}

const unsavedProfileChanges: CanDeactivateFn<UnsavedChangesAware> = (component) => {
  if (!component?.hasUnsavedChanges()) {
    return true;
  }
  return window.confirm('You have unsaved changes. Leave without saving?');
};

const unsavedRouteChanges: CanDeactivateFn<UnsavedChangesAware> = (component) => {
  if (!component?.hasUnsavedChanges()) {
    return true;
  }
  return window.confirm('You have unsaved changes. Leave without saving?');
};

export const appRoutes: Route[] = [
  {
    path: 'unauthorized',
    component: AccessDeniedComponent,
  },
  {
    path: 'profile/email/verify',
    loadComponent: () =>
      import('@org/member-feature-profile').then((m) => m.EmailVerifyComponent),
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
      {
        path: 'home',
        loadComponent: () =>
          import('@org/member-feature-leads').then((m) => m.MemberHomeComponent),
      },
      {
        path: 'leads',
        loadComponent: () =>
          import('@org/member-feature-leads').then((m) => m.LeadsListComponent),
      },
      {
        path: 'leads/dismissed',
        loadComponent: () =>
          import('@org/member-feature-leads').then((m) => m.LeadsListComponent),
        data: { mode: 'dismissed' },
      },
      {
        path: 'leads/:id',
        loadComponent: () =>
          import('@org/member-feature-leads').then((m) => m.LeadDetailComponent),
      },
      {
        path: 'me',
        loadComponent: () =>
          import('@org/member-feature-profile').then((m) => m.MeHubComponent),
      },
      {
        path: 'profile/edit',
        loadComponent: () =>
          import('@org/member-feature-profile').then((m) => m.EditProfileComponent),
        canDeactivate: [unsavedProfileChanges],
      },
      {
        path: 'profile/preview',
        loadComponent: () =>
          import('@org/member-feature-profile').then(
            (m) => m.ProfilePreviewComponent,
          ),
      },
      {
        path: 'profile/role',
        loadComponent: () =>
          import('@org/member-feature-profile').then((m) => m.ChangeRoleComponent),
      },
      {
        path: 'profile/deactivate',
        loadComponent: () =>
          import('@org/member-feature-profile').then(
            (m) => m.DeactivateAccountComponent,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('@org/member-feature-profile').then((m) => m.MyProfileComponent),
      },
      {
        path: 'route',
        loadComponent: () =>
          import('@org/member-feature-route').then((m) => m.MyRouteComponent),
      },
      {
        path: 'route/edit',
        loadComponent: () =>
          import('@org/member-feature-route').then((m) => m.RouteEditComponent),
        canDeactivate: [unsavedRouteChanges],
      },
      {
        path: 'route/review',
        loadComponent: () =>
          import('@org/member-feature-route').then((m) => m.RouteReviewComponent),
      },
      {
        path: 'route/history',
        loadComponent: () =>
          import('@org/member-feature-route').then((m) => m.RouteHistoryComponent),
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
