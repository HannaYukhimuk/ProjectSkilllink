import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { User } from '../../../../core/models/user.model';
import { AssignmentService, AssignmentFilterRequest } from '../../../../core/services/assignment.service';
import { UserService } from '../../../../core/services/user.service';
import { ReviewService } from '../../../../core/services/review.service';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatGridListModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    TranslatePipe
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private assignmentService = inject(AssignmentService);
  private userService = inject(UserService);
  private reviewService = inject(ReviewService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  currentUser: User | null = null;
  isAdmin = false;
  isCustomer = false;
  isUser = false;
  isLoading = true;

  stats = {
    openAssignments: 0,
    inProgressAssignments: 0,
    completedAssignments: 0
  };

  adminStats = {
    totalUsers: 0,
    totalAssignments: 0,
    completedAssignments: 0,
    pendingCertificates: 0
  };

  userRating = '0.0';

  private subscriptions: Subscription[] = [];

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    if (this.currentUser?.role === 'Admin') {
      this.router.navigate(['/admin']);
      return;
    }

    this.isAdmin = this.currentUser?.role === 'Admin';
    this.isCustomer = this.currentUser?.role === 'Customer';
    this.isUser = this.currentUser?.role === 'User';

    this.loadRealStats();

    this.subscriptions.push(
      this.authService.currentUser$.subscribe(user => {
        this.currentUser = user;
        this.isAdmin = user?.role === 'Admin';
        this.isCustomer = user?.role === 'Customer';
        this.isUser = user?.role === 'User';
        this.cdr.detectChanges();
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  private loadRealStats(): void {
    this.isLoading = true;

    if (this.isCustomer) {
      this.loadCustomerStats();
    } else if (this.isUser) {
      this.loadUserStats();
    }
  }

  private loadCustomerStats(): void {
    const userId = this.authService.getUserIdFromToken();
    if (!userId) {
      this.isLoading = false;
      return;
    }

    const openFilter: AssignmentFilterRequest = {
      customerId: userId,
      status: 'Open',
      page: 1,
      pageSize: 1,
      sortBy: 'createdAt',
      sortDescending: true,
      requiredVerifiedSkillIds: [],
      requiredCertificateIds: []
    };

    const inProgressFilter: AssignmentFilterRequest = {
      customerId: userId,
      status: 'InProgress',
      page: 1,
      pageSize: 1,
      sortBy: 'createdAt',
      sortDescending: true,
      requiredVerifiedSkillIds: [],
      requiredCertificateIds: []
    };

    // Загружаем завершённые задания
    const completedFilter: AssignmentFilterRequest = {
      customerId: userId,
      status: 'Completed',
      page: 1,
      pageSize: 1,
      sortBy: 'createdAt',
      sortDescending: true,
      requiredVerifiedSkillIds: [],
      requiredCertificateIds: []
    };

    this.subscriptions.push(
      this.assignmentService.getAssignments(openFilter).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.stats.openAssignments = res.data.totalCount;
          }
          this.cdr.detectChanges();
        },
        error: () => this.cdr.detectChanges()
      }),

      this.assignmentService.getAssignments(inProgressFilter).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.stats.inProgressAssignments = res.data.totalCount;
          }
          this.cdr.detectChanges();
        },
        error: () => this.cdr.detectChanges()
      }),

      this.assignmentService.getAssignments(completedFilter).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.stats.completedAssignments = res.data.totalCount;
          }
          this.cdr.detectChanges();
        },
        error: () => this.cdr.detectChanges()
      })
    );

    // Загружаем рейтинг пользователя
    if (userId) {
      this.subscriptions.push(
        this.reviewService.getUserRating(userId).subscribe({
          next: (res) => {
            if (res.success && res.data) {
              this.userRating = res.data.averageRating.toFixed(1);
            }
            this.isLoading = false;
            this.cdr.detectChanges();
          },
          error: () => {
            this.isLoading = false;
            this.cdr.detectChanges();
          }
        })
      );
    } else {
      this.isLoading = false;
    }
  }

  private loadUserStats(): void {
    const userId = this.authService.getUserIdFromToken();
    if (!userId) {
      this.isLoading = false;
      return;
    }

    // Загружаем задания, где пользователь является исполнителем
    const assignmentsFilter: AssignmentFilterRequest = {
      executorId: userId,
      page: 1,
      pageSize: 100,
      sortBy: 'createdAt',
      sortDescending: true,
      requiredVerifiedSkillIds: [],
      requiredCertificateIds: []
    };

    this.subscriptions.push(
      this.assignmentService.getAssignments(assignmentsFilter).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            const assignments = res.data.items;
            this.stats.openAssignments = assignments.filter(a => a.status === 'Open').length;
            this.stats.inProgressAssignments = assignments.filter(a => a.status === 'InProgress').length;
            this.stats.completedAssignments = assignments.filter(a => a.status === 'Completed').length;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Error loading user assignments:', err);
          this.cdr.detectChanges();
        }
      })
    );

    // Загружаем рейтинг пользователя
    if (userId) {
      this.subscriptions.push(
        this.reviewService.getUserRating(userId).subscribe({
          next: (res) => {
            if (res.success && res.data) {
              this.userRating = res.data.averageRating.toFixed(1);
            }
            this.isLoading = false;
            this.cdr.detectChanges();
          },
          error: () => {
            this.isLoading = false;
            this.cdr.detectChanges();
          }
        })
      );
    } else {
      this.isLoading = false;
    }
  }

  getAvatarLetter(): string {
    if (!this.currentUser?.login) return '?';
    return this.currentUser.login.charAt(0).toUpperCase();
  }

  getDisplayName(): string {
    if (!this.currentUser?.login) return 'Гость';
    return this.currentUser.login;
  }

  getRoleIcon(): string {
    if (this.isCustomer) return 'business';
    if (this.isUser) return 'person';
    return 'admin_panel_settings';
  }

  getRoleName(): string {
    if (this.isCustomer) return 'Заказчик';
    if (this.isUser) return 'Исполнитель';
    return 'Администратор';
  }

  logout(): void {
    this.authService.logout();
  }
}
