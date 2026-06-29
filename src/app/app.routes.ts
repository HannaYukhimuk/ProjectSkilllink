import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { AdminGuard } from './core/guards/admin.guard';
import { CustomerGuard } from './core/guards/customer.guard';
import { GuestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/components/home/home.component')
      .then(m => m.HomeComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/components/register/register.component')
      .then(m => m.RegisterComponent),
    canActivate: [GuestGuard]
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/components/login/login.component')
      .then(m => m.LoginComponent),
    canActivate: [GuestGuard]
  },
  {
    path: 'about',
    loadComponent: () => import('./features/pages/about/about.component')
      .then(m => m.AboutComponent)
  },
  {
    path: 'privacy-policy',
    loadComponent: () => import('./features/pages/privacy-policy/privacy-policy.component')
      .then(m => m.PrivacyPolicyComponent)
  },
  {
    path: 'terms-of-service',
    loadComponent: () => import('./features/pages/terms-of-service/terms-of-service.component')
      .then(m => m.TermsOfServiceComponent)
  },
  {
    path: 'faq',
    loadComponent: () => import('./features/pages/faq/faq.component')
      .then(m => m.FaqComponent)
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/components/dashboard/dashboard.component')
      .then(m => m.DashboardComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'profile',
    loadComponent: () => import('./features/profile/components/profile-page/profile-page.component')
      .then(m => m.ProfilePageComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'assignments',
    loadComponent: () => import('./features/assignments/components/assignment-list/assignment-list.component')
      .then(m => m.AssignmentListComponent)
  },
  {
    path: 'assignments/create',
    loadComponent: () => import('./features/assignments/components/create-assignment/create-assignment.component')
      .then(m => m.CreateAssignmentComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'assignments/:id',
    loadComponent: () => import('./features/assignments/components/assignment-detail/assignment-detail.component')
      .then(m => m.AssignmentDetailComponent)
  },
  {
    path: 'assignments/my',
    loadComponent: () => import('./features/assignments/components/my-assignments/my-assignments.component')
      .then(m => m.MyAssignmentsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'notifications',
    loadComponent: () => import('./features/notifications/notifications-page.component')
      .then(m => m.NotificationsPageComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'create-ticket',
    loadComponent: () => import('./features/tickets/components/create-ticket/create-ticket.component')
      .then(m => m.CreateTicketComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'my-tickets',
    loadComponent: () => import('./features/tickets/components/my-tickets/my-tickets.component')
      .then(m => m.MyTicketsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'ticket/:id',
    loadComponent: () => import('./features/tickets/components/ticket-detail/ticket-detail.component')
      .then(m => m.TicketDetailComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'admin/tickets',
    loadComponent: () => import('./features/admin/components/tickets/admin-tickets/admin-tickets.component')
      .then(m => m.AdminTicketsComponent),
    canActivate: [AuthGuard, AdminGuard]
  },
  {
    path: 'chat',
    loadComponent: () => import('./features/chat/chat.component')
      .then(m => m.ChatComponent),
    canActivate: [AuthGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/chat/components/chat-empty/chat-empty.component')
          .then(m => m.ChatEmptyComponent)
      },
      {
        path: ':id',
        loadComponent: () => import('./features/chat/components/chat-window/chat-window.component')
          .then(m => m.ChatWindowComponent)
      }
    ]
  },

  {
    path: 'my-statistics',
    loadComponent: () => import('./features/dashboard/components/customer-statistics/customer-statistics.component')
      .then(m => m.CustomerStatisticsComponent),
    canActivate: [AuthGuard, CustomerGuard]
  },

  {
    path: 'user/offered',
    loadComponent: () => import('./features/user/offered-assignments/offered-assignments.component')
      .then(m => m.OfferedAssignmentsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'user/current',
    loadComponent: () => import('./features/user/current-assignments/current-assignments.component')
      .then(m => m.CurrentAssignmentsComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'user/completed',
    loadComponent: () => import('./features/user/completed-assignments/completed-assignments.component')
      .then(m => m.CompletedAssignmentsComponent),
    canActivate: [AuthGuard]
  },

  {
    path: 'customer/available',
    loadComponent: () => import('./features/worker/available-assignments/available-assignments.component')
      .then(m => m.CustomerAvailableAssignmentsComponent),
    canActivate: [AuthGuard, CustomerGuard]
  },
  {
    path: 'customer/current',
    loadComponent: () => import('./features/worker/current-assignments/current-assignments.component')
      .then(m => m.CustomerCurrentAssignmentsComponent),
    canActivate: [AuthGuard, CustomerGuard]
  },
  {
    path: 'customer/completed',
    loadComponent: () => import('./features/worker/completed-assignments/completed-assignments.component')
      .then(m => m.CustomerCompletedAssignmentsComponent),
    canActivate: [AuthGuard, CustomerGuard]
  },

  {
    path: 'users',
    loadComponent: () => import('./features/users/components/users-list/users-list.component')
      .then(m => m.UsersListComponent)
  },
  {
    path: 'users/:id',
    loadComponent: () => import('./features/users/components/user-public-profile/user-public-profile.component')
      .then(m => m.UserPublicProfileComponent)
  },

  {
    path: 'app-reviews',
    loadComponent: () => import('./features/reviews/components/app-reviews/app-reviews.component')
      .then(m => m.AppReviewsComponent)
  },

  {
    path: 'admin',
    loadComponent: () => import('./features/admin/components/admin-dashboard/admin-dashboard.component')
      .then(m => m.AdminDashboardComponent),
    canActivate: [AuthGuard, AdminGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/admin/components/admin-home/admin-home.component')
          .then(m => m.AdminHomeComponent)
      },
      {
        path: 'topics',
        loadComponent: () => import('./features/admin/components/topics/topics.component')
          .then(m => m.TopicsComponent)
      },
      {
        path: 'users',
        loadComponent: () => import('./features/admin/components/users/users.component')
          .then(m => m.UsersComponent)
      },
      {
        path: 'skills',
        loadComponent: () => import('./features/admin/components/skills/skills.component')
          .then(m => m.SkillsComponent)
      },
      {
        path: 'certificates',
        loadComponent: () => import('./features/admin/components/certificates/certificates.component')
          .then(m => m.AdminCertificatesComponent)
      },
      {
        path: 'certificate/:id',
        loadComponent: () => import('./features/profile/components/certificate-detail/certificate-detail.component')
          .then(m => m.CertificateDetailComponent),
        canActivate: [AuthGuard]
      },
      {
        path: 'assignments',
        loadComponent: () => import('./features/admin/components/assignments/admin-assignments/admin-assignments.component')
          .then(m => m.AdminAssignmentsComponent)
      },
      {
        path: 'app-reviews',
        loadComponent: () => import('./features/admin/components/reviews-admin/reviews-admin.component')
          .then(m => m.ReviewsAdminComponent)
      },
      {
        path: 'statistics-access',
        loadComponent: () => import('./features/admin/components/statistics-access/statistics-access.component')
          .then(m => m.StatisticsAccessComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

