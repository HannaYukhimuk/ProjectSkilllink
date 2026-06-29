import {ChangeDetectorRef, Component, Input, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ReviewService } from '../../../core/services/review.service';
import { Review, PaginatedReviews } from '../../../core/models/review.model';
import { RatingDisplayComponent } from '../rating-display/rating-display.component';
import { AuthService } from '../../../core/services/auth.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-reviews-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatIconModule,
    MatChipsModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    RatingDisplayComponent,
    TranslatePipe
  ],
  templateUrl: './reviews-list.component.html',
  styleUrls: ['./reviews-list.component.scss']
})
export class ReviewsListComponent implements OnInit {
  @Input() userId?: string;
  @Input() assignmentId?: string;
  @Input() showReviewForm: boolean = true;
  @Input() showTestReview: boolean = true;

  reviews: Review[] = [];
  totalCount = 0;
  pageSize = 10;
  currentPage = 0;
  isLoading = true;

  testReviewDate = new Date();

  reviewForm!: FormGroup;
  formRating = 0;
  formSubmitted = false;
  isSubmitting = false;
  ratingError = false;
  hasAlreadyReviewed = false;
  isAuthenticated = false;
  currentUserId = '';

  constructor(
    private reviewService: ReviewService,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.reviewForm = this.fb.group({
      comment: ['', [Validators.required, Validators.minLength(20)]]
    });
  }

  ngOnInit(): void {
    this.isAuthenticated = !!this.authService.getToken();
    this.currentUserId = this.authService.getCurrentUser()?.id || '';
    this.loadReviews();
    if (this.userId && this.isAuthenticated && this.userId !== this.currentUserId) {
      this.checkIfAlreadyReviewed();
    }
  }

  checkIfAlreadyReviewed(): void {
    this.reviewService.checkUserReviewed(this.userId!, this.currentUserId).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.hasAlreadyReviewed = response.data.hasReviewed;
        }
      },
      error: () => {
        this.hasAlreadyReviewed = false;
      }
    });
  }

  setRating(rating: number): void {
    this.formRating = rating;
    this.ratingError = false;
    this.formSubmitted = false;
  }

  submitReview(): void {
    this.formSubmitted = true;
    this.ratingError = this.formRating === 0;

    if (this.reviewForm.invalid || this.formRating === 0) {
      return;
    }

    if (!this.userId) return;

    this.isSubmitting = true;

    this.reviewService.createUserReview({
      targetUserId: this.userId,
      grade: this.formRating,
      comment: this.reviewForm.value.comment
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.formRating = 0;
          this.reviewForm.reset();
          this.formSubmitted = false;
          this.hasAlreadyReviewed = true;
          this.loadReviews();
        }
        this.isSubmitting = false;
      },
      error: (error) => {
        console.error('Error submitting review:', error);
        this.isSubmitting = false;
      }
    });
  }

  loadReviews(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    if (this.userId) {
      this.reviewService.getUserReviews(this.userId, this.currentPage + 1, this.pageSize)
        .subscribe({
          next: (response: any) => {
            console.log('User reviews response:', response);
            if (response.success && response.data) {
              this.reviews = response.data.items || response.data;
              this.totalCount = response.data.totalCount || this.reviews.length;
            }
            setTimeout(() => {
              this.isLoading = false;
              this.cdr.detectChanges();
            }, 0);
          },
          error: (error) => {
            console.error('Error loading user reviews:', error);
            setTimeout(() => {
              this.isLoading = false;
              this.cdr.detectChanges();
            }, 0);
          }
        });
    } else {
      setTimeout(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }, 0);
    }
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.loadReviews();
  }
}
