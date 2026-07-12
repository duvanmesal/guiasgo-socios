import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { guideGuard } from './core/guards/guide.guard';

export const routes: Routes = [
  {
    path: 'welcome',
    loadComponent: () => import('./features/onboarding/welcome/welcome.page').then((m) => m.WelcomePage),
  },
  {
    path: 'auth/login',
    loadComponent: () => import('./features/auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'auth/register',
    loadComponent: () => import('./features/auth/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'onboarding/profile',
    canActivate: [authGuard, guideGuard],
    loadComponent: () =>
      import('./features/onboarding/profile-setup/profile-setup.page').then((m) => m.ProfileSetupPage),
  },
  {
    path: 'onboarding/documents',
    canActivate: [authGuard, guideGuard],
    loadComponent: () =>
      import('./features/onboarding/documents-setup/documents-setup.page').then((m) => m.DocumentsSetupPage),
  },
  {
    path: 'onboarding/review',
    canActivate: [authGuard, guideGuard],
    loadComponent: () =>
      import('./features/onboarding/review/review.page').then((m) => m.ReviewPage),
  },
  {
    path: 'home',
    canActivate: [authGuard, guideGuard],
    loadComponent: () => import('./features/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'requests',
    canActivate: [authGuard, guideGuard],
    loadComponent: () => import('./features/requests/requests.page').then((m) => m.RequestsPage),
  },
  {
    path: 'service/active',
    canActivate: [authGuard, guideGuard],
    loadComponent: () =>
      import('./features/active-service/active-service.page').then((m) => m.ActiveServicePage),
  },
  {
    path: 'availability',
    canActivate: [authGuard, guideGuard],
    loadComponent: () => import('./features/availability/availability.page').then((m) => m.AvailabilityPage),
  },
  {
    path: 'documents',
    canActivate: [authGuard, guideGuard],
    loadComponent: () => import('./features/documents/documents.page').then((m) => m.DocumentsPage),
  },
  {
    path: 'profile',
    canActivate: [authGuard, guideGuard],
    loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage),
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./features/admin/admin-guides.page').then((m) => m.AdminGuidesPage),
  },
  {
    path: 'admin/guides/:id',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-guide-detail.page').then((m) => m.AdminGuideDetailPage),
  },
  {
    path: 'schedule',
    canActivate: [authGuard, guideGuard],
    loadComponent: () =>
      import('./features/schedule/schedule.page').then((m) => m.SchedulePage),
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/notifications/notifications.page').then((m) => m.NotificationsPage),
  },
  {
    path: 'admin/experiences',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-experiences.page').then((m) => m.AdminExperiencesPage),
  },
  {
    path: 'admin/services',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-services.page').then((m) => m.AdminServicesPage),
  },
  {
    path: 'admin/services/:id',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-service-timeline.page').then(
        (m) => m.AdminServiceTimelinePage,
      ),
  },
  {
    path: '',
    redirectTo: 'welcome',
    pathMatch: 'full',
  },
];
