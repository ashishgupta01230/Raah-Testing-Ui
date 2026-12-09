import { Component } from '@angular/core';
import {
  AppLayoutComponent,
  SidebarNavItem,
  DASHBOARD_ICON,
  LEADS_ICON,
} from '@org/layout';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [AppLayoutComponent],
  template: `
    <app-layout
      [navItems]="navItems"
      brandName="Raah"
      appSubtitle="Admin Portal"
      title="Matching Admin"
      homeRoute="/dashboard"
      [showFooter]="true"
    />
  `,
})
export class AdminLayoutComponent {
  readonly navItems: SidebarNavItem[] = [
    {
      name: 'Dashboard',
      icon: DASHBOARD_ICON,
      section: 'MAIN',
      path: '/dashboard',
    },
    {
      name: 'Matching',
      icon: LEADS_ICON,
      section: 'MATCHING',
      subItems: [
        { name: 'Matching Health', path: '/matching-health' },
        { name: 'Configuration', path: '/config' },
        { name: 'Test Match', path: '/config/test-match' },
      ],
    },
  ];
}
