import {Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, debounceTime, distinctUntilChanged, takeUntil, finalize } from 'rxjs';

import { RatingDisplayComponent } from '../../../../shared/components/rating-display/rating-display.component';
import { AuthService } from '../../../../core/services/auth.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import {environment} from '../../../../../environments/environment';

interface UserListItem {
  id: string;
  login: string;
  email: string;
  role: string;
  createdAt: Date;
  profile: {
    fullName: string;
    avatarUrl?: string;
    bio?: string;
    location?: string;
    company?: string;
    profession?: string;
    website?: string;
  };
  stats?: {
    totalReviews: number;
    averageRating: number;
    completedTasks: number;
    totalLikes: number;
  };
  skills: string[];
  isActive: boolean;
}

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatPaginatorModule,
    MatDividerModule,
    RatingDisplayComponent,
    TranslatePipe
  ],
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UsersListComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  users: UserListItem[] = [];
  isLoading = true;
  errorMessage = '';
  totalCount = 0;
  pageSize = 12;
  currentPage = 0;

  searchControl = this.fb.control('');
  roleControl = this.fb.control('');
  sortControl = this.fb.control('joined_desc');

  private destroy$ = new Subject<void>();
  private isLoadingRequest = false;

  ngOnInit(): void {
    this.loadUsers();

    this.searchControl.valueChanges
      .pipe(
        debounceTime(600),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (!this.isLoadingRequest) {
          this.currentPage = 0;
          this.loadUsers();
        }
      });

    this.roleControl.valueChanges
      .pipe(
        debounceTime(100),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (!this.isLoadingRequest) {
          this.currentPage = 0;
          this.loadUsers();
        }
      });

    this.sortControl.valueChanges
      .pipe(
        debounceTime(100),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (!this.isLoadingRequest) {
          this.loadUsers();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadUsers(): void {
    const token = this.authService.getToken();
    if (!token) {
      this.errorMessage = 'Требуется авторизация. Пожалуйста, войдите в систему.';
      this.isLoading = false;
      this.cdr.markForCheck();
      return;
    }

    if (this.isLoadingRequest) {
      return;
    }

    this.isLoadingRequest = true;
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const params = new URLSearchParams();

    if (this.searchControl.value) {
      params.append('searchTerm', this.searchControl.value);
    }
    if (this.roleControl.value) {
      params.append('role', this.roleControl.value);
    }
    params.append('page', (this.currentPage + 1).toString());
    params.append('pageSize', this.pageSize.toString());
    params.append('sortBy', this.getSortField());
    params.append('sortDescending', this.getSortDirection().toString());

    const url = `${environment.apiUrl}/users?${params.toString()}`;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.get<any>(url, { headers })
      .pipe(
        finalize(() => {
          this.isLoadingRequest = false;
          this.isLoading = false;
          this.cdr.markForCheck();
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (response) => {
          if (response && response.success) {
            if (response.data) {
              if (Array.isArray(response.data)) {
                this.users = response.data;
                this.totalCount = response.data.length;
              } else if (response.data.items) {
                this.users = response.data.items;
                this.totalCount = response.data.totalCount || response.data.items.length;
              } else {
                this.users = [];
                this.totalCount = 0;
              }
            } else {
              this.users = [];
              this.totalCount = 0;
            }
            this.errorMessage = '';
          } else if (response && !response.success) {
            this.errorMessage = response.error || 'Ошибка загрузки пользователей';
          } else {
            this.errorMessage = 'Не удалось загрузить список пользователей';
          }
          this.cdr.markForCheck();
        },
        error: (error: HttpErrorResponse) => {
          console.error('Error loading users:', error);

          if (error.status === 401) {
            this.errorMessage = 'Требуется авторизация. Пожалуйста, войдите в систему.';
            setTimeout(() => {
              this.authService.logout();
              this.router.navigate(['/login']);
            }, 2000);
          } else if (error.status === 404) {
            this.errorMessage = 'API для списка пользователей не найден. Проверьте настройки бэкенда.';
          } else if (error.status === 403) {
            this.errorMessage = 'Недостаточно прав для просмотра списка пользователей.';
          } else if (error.status === 500) {
            this.errorMessage = 'Ошибка на сервере. Пожалуйста, попробуйте позже.';
          } else {
            this.errorMessage = `Ошибка загрузки: ${error.message || 'Неизвестная ошибка'}`;
          }
          this.cdr.markForCheck();
        }
      });
  }

  private getSortField(): string {
    const sort = this.sortControl.value;
    switch(sort) {
      case 'rating_desc':
      case 'rating_asc':
        return 'rating';
      case 'tasks_desc':
      case 'tasks_asc':
        return 'completedTasksCount';
      case 'joined_desc':
      case 'joined_asc':
        return 'createdAt';
      case 'login_asc':
        return 'login';
      default:
        return 'createdAt';
    }
  }

  private getSortDirection(): boolean {
    const sort = this.sortControl.value;
    return sort === 'rating_desc' || sort === 'tasks_desc' || sort === 'joined_desc';
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.loadUsers();
  }

  viewProfile(userId: string): void {
    this.router.navigate(['/users', userId]);
  }

  startChat(userId: string): void {
    if (!this.authService.getToken()) {
      this.snackBar.open('Войдите чтобы начать чат', 'Закрыть', { duration: 3000 });
      return;
    }
    this.router.navigate(['/chat', userId]);
  }

  getRoleName(role: string): string {
    switch(role) {
      case 'Worker': return this.getTranslation('users.customers');
      case 'Admin': return this.getTranslation('users.admins');
      default: return this.getTranslation('users.executors');
    }
  }

  private getTranslation(key: string): string {
    const translations: Record<string, string> = {
      'users.customers': 'Заказчик',
      'users.admins': 'Администратор',
      'users.executors': 'Исполнитель'
    };
    return translations[key] || key;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    // Проверяем, чтобы избежать бесконечного цикла
    if (img.src && img.src.includes('/assets/default-avatar.svg')) {
      return;
    }
    img.src = '/assets/default-avatar.svg';
  }
}
