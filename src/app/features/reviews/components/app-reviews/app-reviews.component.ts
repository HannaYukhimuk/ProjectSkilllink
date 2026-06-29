import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { ReviewService } from '../../../../core/services/review.service';
import { Review, AppReviewsResponse } from '../../../../core/models/review.model';
import { RatingDisplayComponent } from '../../../../shared/components/rating-display/rating-display.component';
import { AuthService } from '../../../../core/services/auth.service';
import {TranslatePipe} from '../../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-app-reviews',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTabsModule,
    MatDividerModule,
    MatChipsModule,
    RatingDisplayComponent,
    TranslatePipe
  ],
  templateUrl: './app-reviews.component.html',
  styleUrls: ['./app-reviews.component.scss']
})
export class AppReviewsComponent implements OnInit {
  private reviewService = inject(ReviewService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  reviewForm: FormGroup;
  formRating = 0;
  ratingError = false;
  isSubmitting = false;
  isAuthenticated = false;

  approvedReviews: Review[] = [];
  userReviews: Review[] = [];
  isLoadingReviews = true;

  averageRating = 0;
  totalReviews = 0;
  distribution: Record<number, number> = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
  canWriteReview = true;

  constructor() {
    this.reviewForm = this.fb.group({
      comment: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(2000)]],
      pros: ['', Validators.maxLength(500)],
      cons: ['', Validators.maxLength(500)]
    });
  }

  ngOnInit(): void {
    this.isAuthenticated = !!this.authService.getToken();
    this.loadReviews();
  }

  loadReviews(): void {
    this.isLoadingReviews = true;

    this.reviewService.getAppReviews().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.approvedReviews = response.data.approved;
          this.userReviews = response.data.myReviews || [];
          this.averageRating = response.data.averageRating;
          this.totalReviews = response.data.totalCount;
          this.distribution = response.data.distribution;

          // Если пользователь уже оставил отзыв, скрываем форму
          if (this.userReviews.length > 0) {
            this.canWriteReview = false;
          }
        }
        this.isLoadingReviews = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading reviews:', error);
        this.isLoadingReviews = false;
        this.cdr.detectChanges();
      }
    });
  }

  setRating(rating: number): void {
    this.formRating = rating;
    this.ratingError = false;
  }

  submitReview(): void {
    if (this.formRating === 0) {
      this.ratingError = true;
      this.snackBar.open('Пожалуйста, поставьте оценку', 'Закрыть', { duration: 3000 });
      return;
    }

    if (this.reviewForm.invalid) {
      this.snackBar.open('Пожалуйста, заполните обязательные поля', 'Закрыть', { duration: 3000 });
      return;
    }

    this.isSubmitting = true;

    this.reviewService.createAppReview({
      grade: this.formRating,
      comment: this.reviewForm.value.comment,
      pros: this.reviewForm.value.pros,
      cons: this.reviewForm.value.cons
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Спасибо за отзыв! Он будет опубликован после проверки.', 'Закрыть', { duration: 5000 });
          this.reviewForm.reset();
          this.formRating = 0;
          this.canWriteReview = false;
          this.loadReviews();
        } else {
          this.snackBar.open(response.error || 'Ошибка отправки отзыва', 'Закрыть', { duration: 3000 });
        }
        this.isSubmitting = false;
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка отправки отзыва', 'Закрыть', { duration: 3000 });
        this.isSubmitting = false;
      }
    });
  }

  markHelpful(review: Review): void {
    if (!this.isAuthenticated) {
      this.snackBar.open('Войдите, чтобы оценить отзыв', 'Закрыть', { duration: 3000 });
      return;
    }

    this.reviewService.markAppReviewHelpful(review.id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          review.isHelpfulByUser = !review.isHelpfulByUser;
          review.helpfulCount += review.isHelpfulByUser ? 1 : -1;
          this.snackBar.open(
            review.isHelpfulByUser ? 'Спасибо за оценку!' : 'Вы убрали оценку',
            'Закрыть',
            { duration: 2000 }
          );
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }

  getPercentage(star: number): number {
    if (this.totalReviews === 0) return 0;
    return (this.distribution[star] / this.totalReviews) * 100;
  }

  getStatusColor(status: string): string {
    switch(status) {
      case 'Approved': return 'primary';
      case 'Rejected': return 'warn';
      default: return 'accent';
    }
  }

  getStatusText(status: string): string {
    switch(status) {
      case 'Approved': return 'Одобрен';
      case 'Rejected': return 'Отклонен';
      default: return 'На проверке';
    }
  }

  get hasUserReviews(): boolean {
    return this.userReviews.length > 0;
  }
}
