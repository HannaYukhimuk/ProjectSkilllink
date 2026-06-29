import { Component, inject, OnInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { RatingDisplayComponent } from '../../../../shared/components/rating-display/rating-display.component';
import { ReviewsListComponent } from '../../../../shared/components/reviews-list/reviews-list.component';
import { ReviewFormComponent } from '../../../../shared/components/review-form/review-form.component';
import { AuthService } from '../../../../core/services/auth.service';
import { ReviewService } from '../../../../core/services/review.service';
import { ApiResponse } from '../../../../core/models/topic.model';
import { Review, UserRating } from '../../../../core/models/review.model';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';
import {environment} from '../../../../../environments/environment';

interface PublicUser {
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
  stats: {
    totalReviews: number;
    averageRating: number;
    completedTasks: number;
    totalLikes: number;
  };
  skills: string[];
  isLikedByCurrentUser: boolean;
}

@Component({
  selector: 'app-user-public-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    RatingDisplayComponent,
    ReviewsListComponent,
    ReviewFormComponent,
    TranslatePipe
  ],
  templateUrl: './user-public-profile.component.html',
  styleUrls: ['./user-public-profile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserPublicProfileComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private reviewService = inject(ReviewService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  userId: string = '';
  user: PublicUser | null = null;
  userRating: number = 0;
  isLoading = true;
  isAuthenticated = false;
  currentUserId = '';
  hasAlreadyReviewed = false;

  get canLeaveReview(): boolean {
    return this.isAuthenticated &&
      this.user !== null &&
      this.user.id !== this.currentUserId &&
      !this.hasAlreadyReviewed;
  }

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('id') || '';
    this.isAuthenticated = !!this.authService.getToken();
    this.currentUserId = this.authService.getCurrentUser()?.id || '';

    if (this.userId) {
      this.loadUserProfile();
      this.loadUserRating();
      this.checkIfAlreadyReviewed();
    }
  }

  loadUserProfile(): void {
    this.isLoading = true;
    this.cdr.markForCheck();

    const endpoints = [
      `${environment.apiUrl}/Profile/${this.userId}`,
      `${environment.apiUrl}/api/users/${this.userId}`,
      `${environment.apiUrl}/api/Users/${this.userId}`
    ];

    this.tryLoadProfile(endpoints, 0);
  }

  loadUserRating(): void {
    // Загружаем рейтинг пользователя
    this.reviewService.getUserRating(this.userId).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.userRating = response.data.averageRating;
          this.cdr.markForCheck();
        }
      },
      error: (error) => {
        console.error('Error loading user rating:', error);
        this.userRating = 0;
      }
    });
  }

  private tryLoadProfile(endpoints: string[], index: number): void {
    if (index >= endpoints.length) {
      this.snackBar.open('Не удалось загрузить профиль пользователя', 'Закрыть', { duration: 3000 });
      this.isLoading = false;
      this.cdr.markForCheck();
      return;
    }

    const url = endpoints[index];
    console.log(`Trying to load profile from: ${url}`);

    this.http.get<any>(url).subscribe({
      next: (response) => {
        console.log(`Response from ${url}:`, response);

        if (response && (response.success || response.data)) {
          const userData = response.data || response;

          this.user = {
            id: userData.id || this.userId,
            login: userData.login || userData.userName || 'Пользователь',
            email: userData.email || '',
            role: userData.role || 'User',
            createdAt: new Date(userData.createdAt || Date.now()),
            profile: {
              fullName: userData.profile?.fullName || userData.fullName || userData.login || 'Пользователь',
              avatarUrl: userData.profile?.avatarUrl || userData.avatarUrl,
              bio: userData.profile?.bio || userData.bio || null,
              location: userData.profile?.location || userData.location || null,
              company: userData.profile?.company || userData.company || null,
              profession: userData.profile?.profession || userData.profession || null,
              website: userData.profile?.website || userData.website || null
            },
            stats: {
              totalReviews: userData.profile?.totalReviews || userData.totalReviews || 0,
              averageRating: userData.rating || userData.profile?.rating || 0,
              completedTasks: userData.completedTasksCount || userData.profile?.completedTasksCount || 0,
              totalLikes: 0
            },
            skills: userData.skills || [],
            isLikedByCurrentUser: false
          };

          // Если рейтинг ещё не загружен, используем из данных профиля
          if (this.userRating === 0 && this.user.stats.averageRating > 0) {
            this.userRating = this.user.stats.averageRating;
          }

          this.isLoading = false;
          this.cdr.markForCheck();
          return;
        }

        this.tryLoadProfile(endpoints, index + 1);
      },
      error: (error) => {
        console.error(`Error loading from ${url}:`, error.status, error.statusText);
        this.tryLoadProfile(endpoints, index + 1);
      }
    });
  }

  checkIfAlreadyReviewed(): void {
    if (!this.isAuthenticated || this.userId === this.currentUserId) {
      return;
    }

    this.reviewService.checkUserReviewed(this.userId, this.currentUserId).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.hasAlreadyReviewed = response.data.hasReviewed;
          this.cdr.markForCheck();
        }
      },
      error: (error) => {
        console.log('Check review endpoint not available:', error);
      }
    });
  }

  toggleLike(): void {
    if (!this.isAuthenticated) {
      this.snackBar.open('Войдите чтобы поставить лайк', 'Закрыть', { duration: 3000 });
      return;
    }
    this.snackBar.open('Функция лайков временно недоступна', 'Закрыть', { duration: 3000 });
  }

  submitReview(review: { rating: number; comment: string }): void {
    if (!this.isAuthenticated) {
      this.snackBar.open('Войдите чтобы оставить отзыв', 'Закрыть', { duration: 3000 });
      return;
    }

    if (this.hasAlreadyReviewed) {
      this.snackBar.open('Вы уже оставили отзыв этому пользователю', 'Закрыть', { duration: 3000 });
      return;
    }

    this.reviewService.createUserReview({
      targetUserId: this.userId,
      grade: review.rating,
      comment: review.comment
    }).subscribe({
      next: (response: ApiResponse<Review>) => {
        if (response.success) {
          this.snackBar.open('Отзыв успешно отправлен!', 'Закрыть', { duration: 3000 });
          this.hasAlreadyReviewed = true;

          // Обновляем рейтинг
          if (this.user) {
            this.user.stats.totalReviews++;
            const newRating = (this.userRating * (this.user.stats.totalReviews - 1) + review.rating) / this.user.stats.totalReviews;
            this.userRating = Math.round(newRating * 10) / 10;
            this.user.stats.averageRating = this.userRating;
            this.cdr.markForCheck();
          }
        } else {
          this.snackBar.open(response.error || 'Ошибка отправки отзыва', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        console.error('Error submitting review:', error);
        this.snackBar.open(error.error?.error || 'Ошибка отправки отзыва', 'Закрыть', { duration: 3000 });
      }
    });
  }

  onTabChange(event: any): void {
    if (event.index === 1) {
      // Компонент ReviewsListComponent сам обновляется
    }
  }

  getRoleName(role?: string): string {
    switch(role) {
      case 'Customer':
      case 'Worker':
        return 'Заказчик';
      case 'Admin':
        return 'Администратор';
      default:
        return 'Исполнитель';
    }
  }
}
