import { Component, inject, OnInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ReviewService } from '../../../../core/services/review.service';
import { Review } from '../../../../core/models/review.model';
import { RatingDisplayComponent } from '../../../../shared/components/rating-display/rating-display.component';

@Component({
  selector: 'app-reviews-admin',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatPaginatorModule,
    MatDialogModule,
    MatSnackBarModule,
    MatTooltipModule,
    RatingDisplayComponent
  ],
  templateUrl: './reviews-admin.component.html',
  styleUrls: ['./reviews-admin.component.scss']
})
export class ReviewsAdminComponent implements OnInit {
  private reviewService = inject(ReviewService);
  private snackBar = inject(MatSnackBar);
  private cdr = inject(ChangeDetectorRef);

  displayedColumns: string[] = ['author', 'rating', 'comment', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<Review>([]);
  isLoading = true;

  ngOnInit(): void {
    this.loadPendingReviews();
  }

  loadPendingReviews(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.reviewService.getPendingAppReviews().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.dataSource.data = response.data;
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading pending reviews:', error);
        this.snackBar.open('Ошибка загрузки отзывов', 'Закрыть', { duration: 3000 });
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  approveReview(review: Review): void {
    this.reviewService.moderateAppReview(review.id, { isApproved: true }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Отзыв одобрен', 'Закрыть', { duration: 3000 });
          this.loadPendingReviews();
        } else {
          this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }

  rejectReview(review: Review): void {
    const reason = prompt('Укажите причину отклонения:');
    if (reason === null) return;

    if (!reason.trim()) {
      this.snackBar.open('Пожалуйста, укажите причину отклонения', 'Закрыть', { duration: 3000 });
      return;
    }

    this.reviewService.moderateAppReview(review.id, {
      isApproved: false,
      rejectionReason: reason
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.snackBar.open('Отзыв отклонен', 'Закрыть', { duration: 3000 });
          this.loadPendingReviews();
        } else {
          this.snackBar.open(response.error || 'Ошибка', 'Закрыть', { duration: 3000 });
        }
      },
      error: (error) => {
        this.snackBar.open(error.error?.error || 'Ошибка', 'Закрыть', { duration: 3000 });
      }
    });
  }
}
